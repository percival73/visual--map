# views.py
from django.shortcuts import render, get_object_or_404, redirect
from django.views import View
from django.contrib.auth.mixins import LoginRequiredMixin
from django.contrib import messages
from .models import Song, Playlist, Like, Comment
import json
from django.http import JsonResponse
from django.contrib.auth.models import User
from .forms import ReplyForm, Commentform
from django.contrib.auth.decorators import login_required
from django.utils.decorators import method_decorator


class HomeView(View):
    def get(self, request):
        playlists = Playlist.objects.all().order_by('-created_at')
        return render(request, 'home.html', {'playlists': playlists})


class PlaylistView(View):
    def get(self, request, id):
        playlist = get_object_or_404(Playlist, id=id)
        songs = Song.objects.filter(playlist=playlist)
        comments = Comment.objects.filter(playlist=playlist, is_reply=False).order_by('-created_at')
        comment_form = Commentform()
        reply_form = ReplyForm()

        # دریافت همه‌ی پلی‌لیست‌ها (به‌جز پلی‌لیست فعلی، اختیاری)
        all_playlists = Playlist.objects.exclude(id=id).order_by('-created_at')  # یا .all()

        songs_list = []
        for song in songs:
            songs_list.append({
                'id': song.id,
                'title': song.title,
                'artist': song.artist,
                'audio_url': song.audio.url if song.audio else '',
                'cover_url': song.cover.url if song.cover else '',
                'duration': song.duration,
                'playlist': playlist.id,
            })

        context = {
            'playlist': playlist,
            'songs': songs,
            'songs_json': json.dumps(songs_list),
            'comments': comments,
            'comment_form': comment_form,
            'reply_form': reply_form,
            'all_playlists': all_playlists,  # ← اضافه شد
        }
        return render(request, 'playlist.html', context)


@method_decorator(login_required, name='dispatch')
class LikesView(View):
    def post(self, request, id):
        # id مربوط به Song است
        song = get_object_or_404(Song, pk=id)
        feedback_type = request.POST.get('related_type')

        if feedback_type not in ['like', 'dislike']:
            return JsonResponse({'error': 'Invalid type'}, status=400)

        existing_like = Like.objects.filter(user=request.user, song=song).first()

        if existing_like:
            if existing_like.related_type == feedback_type:
                existing_like.delete()
                liked = False
            else:
                existing_like.related_type = feedback_type
                existing_like.save()
                liked = True
        else:
            Like.objects.create(user=request.user, song=song, related_type=feedback_type)
            liked = True

        # برگرداندن پاسخ JSON برای AJAX
        return JsonResponse({
            'status': 'success',
            'liked': liked,
            'type': feedback_type,
            'song_id': song.id,
        })


from django.contrib.auth.mixins import LoginRequiredMixin


class CommentView(LoginRequiredMixin, View):
    login_url = 'accounts:login'
    redirect_field_name = 'next'

    def post(self, request, id):
        try:
            playlist = get_object_or_404(Playlist, pk=id)
            form = Commentform(request.POST)

            if form.is_valid():
                comment = form.save(commit=False)
                comment.user = request.user
                comment.playlist = playlist
                comment.save()

                return JsonResponse({
                    'status': 'success',
                    'message': 'کامنت با موفقیت ثبت شد',
                    'username': comment.user.username,
                    'text': comment.body,  # ← مطمئن شوید که body است
                    'created_at': comment.created_at.strftime('%Y-%m-%d %H:%M')
                })
            else:
                return JsonResponse({'status': 'error', 'errors': form.errors}, status=400)
        except Exception as e:
            import traceback
            traceback.print_exc()
            return JsonResponse({'status': 'error', 'message': str(e)}, status=500)


@method_decorator(login_required, name='dispatch')
class ReplyView(View):
    def post(self, request, id, comment_id):
        playlist = get_object_or_404(Playlist, pk=id)
        comment = get_object_or_404(Comment, pk=comment_id)
        form = ReplyForm(request.POST)

        if form.is_valid():
            reply = form.save(commit=False)
            reply.user = request.user
            reply.playlist = playlist
            reply.reply = comment
            reply.is_reply = True
            reply.save()

        return redirect('music:playlist', id=playlist.id)
