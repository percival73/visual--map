from django import forms
from django.contrib.auth.forms import ReadOnlyPasswordHashField
from django.core.exceptions import ValidationError
from django.contrib.auth.models import User
from django.contrib.auth.forms import UserCreationForm
from django.contrib.auth.password_validation import validate_password
from .models import ProfileU


class RegistrationForm(UserCreationForm):
    email = forms.EmailField()

    class Meta:
        model = User
        fields = ('username', 'email', 'password1', 'password2')

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)

        self.fields['username'].widget.attrs.update({
            'class': 'form-control',
            'placeholder': 'Username',
            'autofocus': True,
        })

        self.fields['email'].widget.attrs.update({
            'class': 'form-control',
            'placeholder': 'Email',
        })

        self.fields['password1'].widget.attrs.update({
            'class': 'form-control',
            'placeholder': 'Password',
        })

        self.fields['password2'].widget.attrs.update({
            'class': 'form-control',
            'placeholder': 'Confirm Password',
        })

    def clean_email(self):
        email = self.cleaned_data['email']
        user = User.objects.filter(
            email__iexact=email).exists()  # iexact وقتی میاری بعد اون فیلدمون حالت مقایسه ی داره از اینا خیلی هست فرمتشم مثل این یه ادر لاین بعد اون کلمه مقایسهی  اینجا میگه که بین آیا کاربری وجود دارد که مقدار فیلد username او بدون حساسیت به حروف بزرگ و کوچک برابر با این username باشد یا نه.
        if user:
            raise ValidationError('Email already registered.')
        return email

    def clean_username(self):
        username = self.cleaned_data['username']
        user = User.objects.filter(username__iexact=username).exists()
        if user:
            raise ValidationError('Username already registered.')
        return username

    def save(self, commit=True):
        user = super().save(commit=False)
        user.email = self.cleaned_data['email']
        if commit:
            user.save()
        return user


class LoginForm(forms.Form):
    email = forms.EmailField(
        widget=forms.TextInput(attrs={'class': 'form-control', 'placeholder': 'Email', 'autofocus': True}),
    )
    password = forms.CharField(
        widget=forms.PasswordInput(attrs={
            'class': 'form-control',
            'placeholder': 'Password',
        })
    )


from django import forms
from django.contrib.auth.models import User
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from .models import ProfileU  # مدل پروفایل شما


class ChangeInfoForm(forms.ModelForm):
    bio = forms.CharField(
        widget=forms.Textarea(attrs={
            'class': 'Bio',
            'placeholder': 'Tell us about yourself...',
            'rows': 4,
            'style': 'resize: none; width: 100%; height: 120px; max-height: 120px; min-height: 120px;',
        }),
        required=False,
        label='Short Bio'
    )

    current_password = forms.CharField(
        widget=forms.PasswordInput(attrs={
            'class': 'user',
            'placeholder': 'Current Password',
        }),
        required=False
    )

    new_password = forms.CharField(
        widget=forms.PasswordInput(attrs={
            'class': 'user',
            'placeholder': 'New Password',
        }),
        required=False
    )

    confirm_new_password = forms.CharField(
        widget=forms.PasswordInput(attrs={
            'class': 'user',
            'placeholder': 'Confirm New Password',
        }),
        required=False
    )

    class Meta:
        model = User
        fields = ('username',)
        widgets = {
            'username': forms.TextInput(attrs={
                'class': 'user',
                'placeholder': 'Username',
            })
        }

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        if self.instance and self.instance.pk:
            profile, created = ProfileU.objects.get_or_create(user=self.instance)
            self.fields['bio'].initial = profile.bio

    def clean_username(self):
        username = self.cleaned_data.get('username')
        if username:
            user_exists = User.objects.filter(username__iexact=username).exclude(pk=self.instance.id).exists()
            if user_exists:
                raise ValidationError('Username already registered.')
        return username

    def clean(self):
        cleaned_data = super().clean()
        current_password = cleaned_data.get('current_password')
        new_password = cleaned_data.get('new_password')
        confirm_password = cleaned_data.get('confirm_new_password')

        if not current_password and not new_password and not confirm_password:
            return cleaned_data

        if current_password and not self.instance.check_password(current_password):
            self.add_error('current_password', 'Current password is incorrect.')

        if new_password or confirm_password:
            if new_password and not confirm_password:
                self.add_error('confirm_new_password', 'Please confirm your new password.')

            if confirm_password and not new_password:
                self.add_error('new_password', 'Please enter a new password.')

            if new_password and confirm_password and new_password != confirm_password:
                self.add_error('new_password', 'New password and confirmation do not match.')
                self.add_error('confirm_new_password', 'New password and confirmation do not match.')

            if new_password and not self.errors.get('new_password'):
                try:
                    validate_password(new_password, self.instance)
                except ValidationError as e:
                    for error in e:
                        self.add_error('new_password', error)

        return cleaned_data

    def save(self, commit=True):
        user = super().save(commit=False)
        new_password = self.cleaned_data.get('new_password')
        if new_password:
            user.set_password(new_password)

        if commit:
            user.save()
            profile, created = ProfileU.objects.get_or_create(user=user)
            profile.bio = self.cleaned_data.get('bio', '')
            profile.save()
        return user