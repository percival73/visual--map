from django.contrib.auth.models import User
from django.db import models


class Song(models.Model):
    title = models.CharField(max_length=100)
    artist = models.CharField(max_length=100)
    playlist = models.ForeignKey('Playlist', on_delete=models.SET_NULL, null=True)
    cover = models.ImageField(upload_to="songs/")
    audio = models.FileField(blank=True, null=True)
    album = models.CharField(max_length=100)
    duration = models.CharField(max_length=20)

    def __str__(self):
        return self.title


class Playlist(models.Model):
    title = models.CharField(max_length=100)
    cover = models.ImageField(upload_to="playlists/", null=True)
    visual = models.FileField(upload_to="playlists/", null=True)
    description = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f'{self.title}-{self.description}'


class Like(models.Model):
    LIKE = 'like'  # کوچیک
    DISLIKE = 'dislike'  # کوچیک
    RELATED_CHOICES = (
        (LIKE, 'Like'),
        (DISLIKE, 'Dislike'),
    )
    song = models.ForeignKey(Song, on_delete=models.CASCADE)
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    related_type = models.CharField(max_length=20, choices=RELATED_CHOICES)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ['song', 'user']

    def __str__(self):
        return f'{self.song}-{self.user}-{self.created_at}'


class Comment(models.Model):
    playlist = models.ForeignKey(Playlist, on_delete=models.CASCADE, related_name='comments')
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='ucomment')
    reply = models.ForeignKey('self', on_delete=models.CASCADE, related_name='replies', blank=True, null=True)
    is_reply = models.BooleanField(default=False)
    body = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f'{self.playlist}-{self.user}-{self.body}'
