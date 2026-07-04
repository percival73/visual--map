from django.urls import path
from . import views

app_name = 'music'

urlpatterns = [
    path('', views.HomeView.as_view(), name='home'),
    path('playlist/<int:id>/', views.PlaylistView.as_view(), name='playlist'),
    # path('test/', views.TestPlaylistView.as_view(), name='test_playlist'),

    # مکانیزم لایک (که خودت نوشتی)
    path('like/<int:id>/', views.LikesView.as_view(), name='like_song'),
    path('playlist/<int:id>/comment/', views.CommentView.as_view(), name='add_comment'),
    path('playlist/<int:id>/comment/<int:comment_id>/reply/', views.ReplyView.as_view(), name='add_reply'),
]



