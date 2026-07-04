from django.shortcuts import render, redirect
from django.views import View
from .forms import RegistrationForm, LoginForm, ChangeInfoForm
from django.contrib.auth.models import User
from django.contrib.auth import authenticate, login, logout
from django.contrib.auth.mixins import LoginRequiredMixin
from .models import ProfileU
from django.contrib.auth import update_session_auth_hash
from django.contrib import messages
from django.contrib.auth import authenticate, login, get_user_model
from .forms import LoginForm
from django.contrib.auth import views as auth_views
from django.urls import reverse_lazy


class RegisterView(View):
    class_form = RegistrationForm

    def dispatch(self, request, *args, **kwargs):
        if request.user.is_authenticated:
            return redirect('music:home')
        return super().dispatch(request, *args, **kwargs)

    def get(self, request):
        form = self.class_form()
        return render(request, 'register.html', {'form': form})

    def post(self, request):
        form = self.class_form(request.POST)
        if form.is_valid():
            cd = form.cleaned_data
            user = User.objects.create_user(username=cd['username'],
                                            email=cd['email'],
                                            password=cd['password1'])
            login(request, user)
            return redirect('music:home')
        return render(request, 'register.html', {'form': form})


User = get_user_model()


class LoginView(View):
    class_form = LoginForm

    def setup(self, request, *args, **kwargs):
        self.next = request.GET.get('next')
        return super().setup(request, *args, **kwargs)

    def dispatch(self, request, *args, **kwargs):
        if request.user.is_authenticated:
            return redirect('music:home')
        return super().dispatch(request, *args, **kwargs)

    def get(self, request):
        form = self.class_form()
        return render(request, 'login.html', {'form': form})

    def post(self, request):
        form = self.class_form(request.POST)
        if form.is_valid():
            email = form.cleaned_data['email']
            password = form.cleaned_data['password']

            try:
                user_obj = User.objects.get(email=email)
            except User.DoesNotExist:
                user_obj = None

            if user_obj is not None:
                user = authenticate(request, username=user_obj.username, password=password)
                if user is not None:
                    login(request, user)
                    next_url = self.next or '/'
                    return redirect(next_url)

            form.add_error(None, 'ایمیل یا رمز عبور اشتباه است')

        return render(request, 'login.html', {'form': form})


class LogoutView(LoginRequiredMixin, View):
    def get(self, request):
        logout(request)
        return redirect('music:home')


class PersonalView(LoginRequiredMixin, View):
    form_class = ChangeInfoForm

    def get(self, request):
        ProfileU.objects.get_or_create(user=request.user)
        form = self.form_class(instance=request.user)
        return render(request, 'personal-panel.html', {'form': form})

    def post(self, request):
        form = self.form_class(request.POST, instance=request.user)

        if form.is_valid():
            user = form.save()
            update_session_auth_hash(request, user)
            messages.success(request, 'Your information has been updated successfully!')
            return redirect('account:personal')
        else:
            for field, errors in form.errors.items():
                for error in errors:
                    messages.error(request, f'{field}: {error}')

        return render(request, 'personal-panel.html', {'form': form})


class UserPasswordResetView(auth_views.PasswordResetView):
    template_name = 'password_reset.html'
    success_url = reverse_lazy('account:password_reset_done')
    email_template_name = 'password_reset_email.html'

    def form_valid(self, form):
        # بعد از ارسال ایمیل، فلگ را در سشن فعال می‌کنیم
        self.request.session['reset_requested'] = True
        return super().form_valid(form)


class UserPasswordResetDoneView(auth_views.PasswordResetDoneView):
    template_name = 'password_reset_done.html'

    def get(self, request, *args, **kwargs):
        if not request.session.get('reset_requested', False):
            return redirect('account:reset-password')
        # در صورت وجود، فلگ را پاک می‌کنیم تا دفعه‌ی بعد دوباره نتواند مستقیم بیاید
        request.session.pop('reset_requested', None)
        return super().get(request, *args, **kwargs)


class UserPasswordResetConfirmView(auth_views.PasswordResetConfirmView):
    template_name = 'password_reset_confirm.html'
    success_url = reverse_lazy('account:password_reset_complete')

    def form_valid(self, form):
        response = super().form_valid(form)
        # بعد از تغییر موفق رمز، فلگ را فعال می‌کنیم
        self.request.session['password_changed'] = True
        return response


class UserPasswordResetCompleteView(auth_views.PasswordResetCompleteView):
    template_name = 'password_reset_complete.html'

    def get(self, request, *args, **kwargs):
        if not request.session.get('password_changed', False):
            return redirect('account:reset-password')
        # پاک کردن فلگ بعد از نمایش
        request.session.pop('password_changed', None)
        return super().get(request, *args, **kwargs)


def custom_404(request, exception):
    return render(request, 'errors/404.html', status=404)


def custom_500(request):
    return render(request, 'errors/500.html', status=500)


def custom_403(request, exception):
    return render(request, 'errors/403.html', status=403)


def custom_400(request, exception):
    return render(request, 'errors/400.html', status=400)
