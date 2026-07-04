# signals.py
from django.db.models.signals import post_save
from django.contrib.auth.models import User
from django.dispatch import receiver
from .models import ProfileU


@receiver(post_save, sender=User)
def save_user_profile(sender, instance, **kwargs):
    # فقط اگه پروفایل وجود داشت ذخیره کن
    if hasattr(instance, 'profileu'):
        instance.profileu.save()
