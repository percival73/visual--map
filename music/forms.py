from django import forms
from music.models import Comment


class Commentform(forms.models.ModelForm):
    class Meta:
        model = Comment
        fields = ['body']
        widgets = {
            'body': forms.Textarea(attrs={

                                          'placeholder': 'Enter your comment here...',
                                          }),

        }


class ReplyForm(forms.ModelForm):
    class Meta:
        model = Comment
        fields = ['body']
        widgets = {
            'body': forms.Textarea(attrs={'cols': 80, 'rows': 5,
                                          'class': 'form-control',
                                          'placeholder': 'Enter your answer here...'}),

        }
