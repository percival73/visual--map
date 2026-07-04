from django.contrib import admin
from .models import *


@admin.register(Playlist)
class MusicAdmin(admin.ModelAdmin):
    list_display = ('title', 'description', 'created_at', 'updated_at',)
    search_fields = ('title',)
    list_filter = ('created_at', 'updated_at',)


@admin.register(Song)
class SongAdmin(admin.ModelAdmin):
    list_display = ('title', 'artist', 'playlist')
    search_fields = ('title',)
    list_filter = ('artist', 'playlist',)


admin.site.register(Like)
admin.site.register(Comment)
