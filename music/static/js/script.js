// ====================== متغیرهای اصلی ======================
const audio = document.getElementById("music");

const playBtn = document.querySelector(".play-btn");
const playIcon = document.querySelector(".play-btn i");

const prevBtn = document.querySelector(".prev-btn");
const nextBtn = document.querySelector(".next-btn");

const progressBar = document.querySelector(".progress-bar");
const soundBar = document.querySelector(".sound-bar");

const currentTimeEl = document.querySelector(".current-time");
const durationEl = document.querySelector(".end-value-music");

const volumeBtn = document.querySelector(".volume-btn");
const volumeIcon = document.querySelector(".volume-btn i");

const songTitle = document.querySelector(".song-title");
const songStatus = document.querySelector(".song-status");

const logo = document.querySelector(".logo");


// ========== ساخت playlist از داده‌های بک‌اند ==========
let playlist = [];
try {
    if (typeof songsData !== 'undefined' && songsData && songsData.length > 0) {
        playlist = songsData.map(song => ({
            id: song.id,
            title: song.title || 'بدون عنوان',
            src: song.audio_url || '',
            artist: song.artist || 'ناشناس',
            cover: song.cover_url || '',
            duration: song.duration || '00:00'
        }));
        console.log('✅ لیست آهنگ‌ها بارگذاری شد:', playlist.length, 'آهنگ');
    } else {
        console.warn('⚠️ داده‌های آهنگ خالی یا تعریف نشده است.');
    }
} catch (e) {
    console.warn('❌ خطا در پردازش داده‌های آهنگ:', e);
    playlist = [];
}

let currentSongIndex = 0;
let isPlaying = false;
let lastVolume = 0.7;
let hideTimer;
let isSliderManuallyClosed = false;
let isLocked = false;
let isMobile = window.innerWidth <= 1024;
let isSliderOpen = false;
let isPlayerHidden = false;

let sliderStartHeight = 80;
let minSliderHeight = 20;
let maxSliderHeight = 100;
let currentSliderHeight = sliderStartHeight;

// ====================== توابع کمکی ======================
function formatTime(time) {
    if (isNaN(time) || time === Infinity) return "00:00";
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function loadSong(index) {
    if (!playlist.length) {
        songTitle.textContent = "No songs";
        songStatus.textContent = "Playlist empty";
        return;
    }
    const song = playlist[index];
    if (!song.src) {
        console.warn('⚠️ آهنگ بدون منبع:', song);
        songTitle.textContent = song.title || 'نامشخص';
        songStatus.textContent = 'فایل وجود ندارد';
        return;
    }

    // تغییر منبع آهنگ
    audio.src = song.src;
    songTitle.textContent = song.title;
    songStatus.textContent = "Ready to play";

    // ریست کردن نوار پلیر به حالت صفر
    progressBar.value = 0;
    currentTimeEl.textContent = "00:00";
    durationEl.textContent = song.duration || "00:00";

    // اجبار مرورگر به بارگذاری مجدد دیتای فایل جدید
    audio.load();

    // یک ترفند کمکی: اگر مرورگر از قبل طول آهنگ را می‌دانست، همینجا نوار را ست کن
    if (audio.duration && !isNaN(audio.duration)) {
        progressBar.max = audio.duration;
        durationEl.textContent = formatTime(audio.duration);
    }
}

// ====================== رویدادهای اصلاح شده پلier ======================

// تغییر در رویداد loadedmetadata برای اطمینان از مقداردهی درست
audio.addEventListener("loadedmetadata", () => {
    if (audio.duration && !isNaN(audio.duration) && audio.duration !== Infinity) {
        progressBar.max = audio.duration;
        durationEl.textContent = formatTime(audio.duration);
    }
});

// این رویداد کمکی اضافه شده تا اگر loadedmetadata زودتر اجرا شد، به محض آماده شدن دیتا نوار اصلاح شود
audio.addEventListener("durationchange", () => {
    if (audio.duration && !isNaN(audio.duration)) {
        progressBar.max = audio.duration;
        durationEl.textContent = formatTime(audio.duration);
    }
});

audio.addEventListener("timeupdate", () => {
    if (audio.duration && !isNaN(audio.duration)) {
        progressBar.value = audio.currentTime;
        currentTimeEl.textContent = formatTime(audio.currentTime);
    }
});

progressBar.addEventListener("input", () => {
    if (audio.duration && !isNaN(audio.duration)) {
        audio.currentTime = parseFloat(progressBar.value);
    }
});

function playSong() {
    if (!playlist.length || !audio.src) {
        console.warn('⚠️ هیچ آهنگی برای پخش وجود ندارد.');
        return;
    }
    const playPromise = audio.play();
    if (playPromise !== undefined) {
        playPromise.then(() => {
            isPlaying = true;
            playIcon.className = "bx bx-pause-circle";
            songStatus.textContent = "Playing";
        }).catch(err => {
            console.warn('⚠️ مرورگر مانع پخش خودکار شد. منتظر تعامل کاربر...');
            songStatus.textContent = 'برای پخش کلیک کنید';
            isPlaying = false;
            playIcon.className = "bx bx-play-circle";
        });
    }
}

function pauseSong() {
    audio.pause();
    isPlaying = false;
    playIcon.className = "bx bx-play-circle";
    songStatus.textContent = "Paused";
}

function updateVolumeIcon(volume) {
    if (volume === 0) volumeIcon.className = "bx bx-volume-mute";
    else if (volume <= 0.5) volumeIcon.className = "bx bx-volume-low";
    else volumeIcon.className = "bx bx-volume-full";
}

// ====================== رویدادهای پلیر ======================
playBtn.addEventListener("click", () => {
    if (isPlaying) pauseSong();
    else playSong();
});

nextBtn.addEventListener("click", () => {
    if (!playlist.length) return;
    currentSongIndex = (currentSongIndex + 1) % playlist.length;
    loadSong(currentSongIndex);
    playSong(); // تغییر دادیم تا در هر صورت تلاش کند پخش کند
    setTimeout(syncActiveWithPlayer, 50);
});

prevBtn.addEventListener("click", () => {
    if (!playlist.length) return;
    if (audio.currentTime > 3) {
        audio.currentTime = 0;
        return;
    }
    currentSongIndex = (currentSongIndex - 1 + playlist.length) % playlist.length;
    loadSong(currentSongIndex);
    playSong();
    setTimeout(syncActiveWithPlayer, 50);
});

// این رویداد برای تمام آهنگ‌ها (از جمله آهنگ اول پس از متد audio.load) اجرا می‌شود
audio.addEventListener("loadedmetadata", () => {
    if (audio.duration) {
        progressBar.max = audio.duration;
        durationEl.textContent = formatTime(audio.duration);
    }
});

audio.addEventListener("timeupdate", () => {
    if (audio.duration) {
        progressBar.value = audio.currentTime;
        currentTimeEl.textContent = formatTime(audio.currentTime);
    }
});

progressBar.addEventListener("input", () => {
    audio.currentTime = parseFloat(progressBar.value);
});

audio.addEventListener("ended", () => {
    if (!playlist.length) return;
    currentSongIndex = (currentSongIndex + 1) % playlist.length;
    loadSong(currentSongIndex);
    playSong();
    setTimeout(syncActiveWithPlayer, 50);
});

soundBar.addEventListener("input", () => {
    const volumeValue = parseFloat(soundBar.value) / 100;
    audio.volume = volumeValue;
    lastVolume = volumeValue;
    updateVolumeIcon(volumeValue);
});

volumeBtn.addEventListener("click", () => {
    if (audio.volume > 0) {
        lastVolume = audio.volume;
        audio.volume = 0;
        soundBar.value = 0;
    } else {
        audio.volume = lastVolume || 0.7;
        soundBar.value = audio.volume * 100;
    }
    updateVolumeIcon(audio.volume);
});

// ====================== مقداردهی اولیه و Autoplay ======================
if (playlist.length) {
    audio.volume = parseFloat(soundBar.value) / 100;
    updateVolumeIcon(audio.volume);
    loadSong(0);

    // تلاش برای پخش به محض لود شدن صفحه
    window.addEventListener('load', () => {
        playSong();
    });

    // ترفند دور زدن محدودیت مرورگر: به محض اولین کلیک کاربر روی صفحه، موزیک پلی می‌شود
    const startPlayOnInteraction = () => {
        if (!isPlaying) {
            playSong();
        }
        // حذف لیسنر بعد از اولین تعامل برای جلوگیری از اجرای مکرر
        document.removeEventListener('click', startPlayOnInteraction);
        document.removeEventListener('touchstart', startPlayOnInteraction);
    };
    document.addEventListener('click', startPlayOnInteraction);
    document.addEventListener('touchstart', startPlayOnInteraction);

} else {
    songTitle.textContent = "No songs";
    songStatus.textContent = "Playlist empty";
}

// ====================== مدیریت اسلایدر ======================
let currentSlide = 0;
const slides = document.querySelectorAll('.slide');
const dots = document.querySelectorAll('.dot');
const wrapper = document.getElementById("mySlider");
const slider = document.getElementById('slider');
const toggleBtn = document.getElementById('sliderToggleBtn');
const player = document.querySelector('.player');
const mobileOverlay = document.getElementById('mobileOverlay');

function goToSlide(index) {
    currentSlide = index;
    if (wrapper) {
        wrapper.style.transform = `translateX(-${currentSlide * 100}%)`;
    }
    dots.forEach((dot, i) => {
        dot.classList.toggle('active', i === currentSlide);
    });
}

function nextSlide() {
    goToSlide((currentSlide + 1) % slides.length);
}
function prevSlide() {
    goToSlide((currentSlide - 1 + slides.length) % slides.length);
}

// ========== مخفی‌سازی پلیر در موبایل ==========
function hidePlayerMobile() {
    if (isMobile && !isLocked && !isSliderOpen) {
        player?.classList.add('hide-left');
        logo?.classList.add('hide-logo'); // پنهان شدن لوگو در موبایل
        isPlayerHidden = true;
    }
}

function showPlayerMobile() {
    if (isMobile && isPlayerHidden) {
        player?.classList.remove('hide-left');
        logo?.classList.remove('hide-logo'); // آشکار شدن لوگو در موبایل
        isPlayerHidden = false;
        clearTimeout(hideTimer);
        hideTimer = setTimeout(hidePlayerMobile, 3000);
    }
}

function handleInteraction() {
    if (isMobile && !isLocked && !isSliderOpen) {
        showPlayerMobile();
    }
}

document.addEventListener('click', handleInteraction);
document.addEventListener('touchstart', handleInteraction);
document.addEventListener('mousemove', handleInteraction);

if (isMobile) {
    setTimeout(hidePlayerMobile, 3000);
}

// ========== توابع دسکتاپ ==========
function hidePlayerAndSlider() {
    if (isLocked || isMobile) return;
    player?.classList.add('hide-left');
    logo?.classList.add('hide-logo'); // پنهان شدن لوگو در دسکتاپ
    if (!isSliderManuallyClosed) {
        slider?.classList.add('hide-right');
    }
}

function showBoth() {
    if (isLocked || isMobile) return;
    player?.classList.remove('hide-left');
    logo?.classList.remove('hide-logo'); // آشکار شدن لوگو در دسکتاپ
    if (!isSliderManuallyClosed) {
        slider?.classList.remove('hide-right');
    }
    resetHideTimer();
}

function resetHideTimer() {
    clearTimeout(hideTimer);
    if (!isMobile) {
        hideTimer = setTimeout(hidePlayerAndSlider, 3000);
    }
}

// ========== مدیریت اسلایدر موبایل ==========
function openMobileSlider() {
    if (isMobile && !isLocked) {
        if (isPlayerHidden) {
            player.classList.remove('hide-left');
            isPlayerHidden = false;
        }
        slider.classList.add('show-mobile');
        mobileOverlay.style.display = 'block';
        document.body.style.overflow = 'hidden';
        document.body.style.position = 'fixed';
        document.body.style.width = '100%';
        isSliderOpen = true;
        clearTimeout(hideTimer);
        currentSliderHeight = sliderStartHeight;
        slider.style.height = currentSliderHeight + 'vh';
        slider.style.bottom = '0';
        slider.style.opacity = '1';
        mobileOverlay.style.opacity = '1';
        slider.classList.remove('fullscreen');
        isFullscreen = false;
    }
}

function closeMobileSlider() {
    if (isMobile) {
        slider.classList.remove('show-mobile');
        mobileOverlay.style.display = 'none';
        document.body.style.overflow = '';
        document.body.style.position = '';
        isSliderOpen = false;
        slider.style.height = sliderStartHeight + 'vh';
        slider.style.bottom = '-100%';
        isFullscreen = false;
        slider.classList.remove('fullscreen');
        if (!isLocked) {
            clearTimeout(hideTimer);
            hideTimer = setTimeout(hidePlayerMobile, 3000);
        }
    }
}

// ========== دکمه سه خط ==========
toggleBtn.addEventListener('click', function(e) {
    e.stopPropagation();
    if (isLocked) return;
    isMobile = window.innerWidth <= 1024;

    if (isMobile) {
        isSliderOpen ? closeMobileSlider() : openMobileSlider();
    } else {
        if (slider.classList.contains('hide-right')) {
            slider.classList.remove('hide-right');
            isSliderManuallyClosed = false;
            resetHideTimer();
        } else {
            slider.classList.add('hide-right');
            isSliderManuallyClosed = true;
            clearTimeout(hideTimer);
        }
    }
});

mobileOverlay.addEventListener('click', function() {
    if (!isLocked && isSliderOpen) {
        closeMobileSlider();
    }
});

// ========== کشیدن اسلایدر (موبایل) ==========
let startY = 0, currentY = 0, isDragging = false, isFullscreen = false;
slider.addEventListener('touchstart', function(e) {
    if (isLocked || !isMobile || !isSliderOpen) return;
    startY = e.touches[0].clientY;
    isDragging = true;
    slider.style.transition = 'none';
    currentSliderHeight = parseFloat(slider.style.height) || sliderStartHeight;
}, { passive: true });

slider.addEventListener('touchmove', function(e) {
    if (isLocked || !isDragging || !isMobile || !isSliderOpen) return;
    currentY = e.touches[0].clientY;
    const diff = currentY - startY;
    const heightChange = (diff / window.innerHeight) * 100;
    let newHeight = currentSliderHeight - heightChange;
    newHeight = Math.min(Math.max(newHeight, minSliderHeight), maxSliderHeight);
    slider.style.height = newHeight + 'vh';
    const progress = (newHeight - minSliderHeight) / (maxSliderHeight - minSliderHeight);
    mobileOverlay.style.opacity = Math.min(progress * 1.2, 1);
    slider.style.opacity = Math.min(progress + 0.3, 1);
    if (newHeight >= maxSliderHeight - 1) {
        slider.classList.add('fullscreen');
        isFullscreen = true;
    } else {
        slider.classList.remove('fullscreen');
        isFullscreen = false;
    }
}, { passive: true });

slider.addEventListener('touchend', function(e) {
    if (isLocked || !isDragging || !isMobile) { isDragging = false; return; }
    isDragging = false;
    const currentHeight = parseFloat(slider.style.height) || sliderStartHeight;
    if (currentHeight >= 85) {
        slider.style.height = '100vh';
        slider.style.bottom = '0';
        mobileOverlay.style.opacity = '1';
        slider.style.opacity = '1';
        slider.classList.add('fullscreen');
        isFullscreen = true;
        slider.style.transition = 'height 0.3s cubic-bezier(0.34, 1.56, 0.64, 1), opacity 0.3s ease';
    } else if (currentHeight <= 40) {
        closeMobileSlider();
        slider.style.transition = 'bottom 0.4s cubic-bezier(0.4, 0, 0.2, 1)';
    } else {
        slider.style.height = sliderStartHeight + 'vh';
        slider.style.bottom = '0';
        mobileOverlay.style.opacity = '1';
        slider.style.opacity = '1';
        slider.classList.remove('fullscreen');
        isFullscreen = false;
        slider.style.transition = 'height 0.3s cubic-bezier(0.34, 1.56, 0.64, 1), opacity 0.3s ease';
    }
    startY = 0; currentY = 0;
    currentSliderHeight = parseFloat(slider.style.height) || sliderStartHeight;
}, { passive: true });

slider.addEventListener('touchmove', function(e) {
    if (isSliderOpen && isDragging) e.preventDefault();
}, { passive: false });

// ========== ریسایز ==========
window.addEventListener('resize', function() {
    const wasMobile = isMobile;
    isMobile = window.innerWidth <= 1024;
    if (isMobile) {
        if (isSliderOpen) openMobileSlider();
        if (!wasMobile && !isPlayerHidden && !isLocked && !isSliderOpen) {
            clearTimeout(hideTimer);
            hideTimer = setTimeout(hidePlayerMobile, 3000);
        }
    } else {
        closeMobileSlider();
        slider.style.bottom = '';
        mobileOverlay.style.display = 'none';
        document.body.style.overflow = '';
        document.body.style.position = '';
        player.classList.remove('hide-left');
        isPlayerHidden = false;
        clearTimeout(hideTimer);
        resetHideTimer();
    }
});

document.addEventListener('mousemove', showBoth);
document.addEventListener('click', showBoth);
document.addEventListener('keydown', showBoth);
resetHideTimer();

document.querySelector('.prev-slide')?.addEventListener('click', prevSlide);
document.querySelector('.next-slide')?.addEventListener('click', nextSlide);
dots.forEach((dot, i) => dot.addEventListener('click', () => goToSlide(i)));

// ====================== همگام‌سازی آهنگ فعال ======================
function syncActiveWithPlayer() {
    const currentSongName = document.querySelector('.song-title')?.innerText;
    if (!currentSongName) return;

    const allSongs = document.querySelectorAll('.slide:first-child .songs');
    allSongs.forEach(song => song.classList.remove('active-song'));

    allSongs.forEach(song => {
        const title = song.querySelector('.info-song h2')?.innerText;
        if (title === currentSongName) {
            song.classList.add('active-song');
            song.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
    });
}

// ====================== کلیک روی آهنگ برای پخش ======================
document.querySelectorAll('.song-link').forEach(link => {
    link.addEventListener('click', function(e) {
        e.preventDefault();
        const songId = this.dataset.songId;
        const index = playlist.findIndex(s => s.id == songId);
        if (index !== -1) {
            currentSongIndex = index;
            loadSong(currentSongIndex);
            playSong();
            setTimeout(syncActiveWithPlayer, 50);
        }
    });
});

// کلیک روی خود آیتم آهنگ (غیر از لینک)
document.querySelectorAll('.slide:first-child .songs').forEach(item => {
    item.addEventListener('click', function(e) {
        if (e.target.closest('.like') || e.target.closest('.dislike')) return;
        const link = this.querySelector('.song-link');
        if (link) link.click();
    });
});

// ====================== لایک/دیسلایک با انتقال مستقیم به صفحه لاگین ======================
document.querySelectorAll('.like, .dislike').forEach(btn => {
    btn.addEventListener('click', function(e) {
        e.preventDefault();
        e.stopPropagation();

        const songId = this.dataset.songId;
        const type = this.classList.contains('like') ? 'like' : 'dislike';
        const otherBtn = this.closest('.icons').querySelector(type === 'like' ? '.dislike' : '.like');

        fetch(`/like/${songId}/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
                'X-CSRFToken': csrftoken
            },
            body: new URLSearchParams({
                'related_type': type
            })
        })
        .then(response => response.text())
        .then(text => {
            // اگر کاربر لاگین نبود، بدون آلرت مستقیم ریدایرکت شود
            if (text.trim().startsWith('<!DOCTYPE') || text.trim().startsWith('<')) {
                window.location.href = '/account/login/';
                return;
            }
            const data = JSON.parse(text);
            if (data.status === 'success') {
                if (data.liked) {
                    this.classList.add('active');
                    otherBtn.classList.remove('active');
                } else {
                    this.classList.remove('active');
                }
            }
        })
        .catch(err => console.error('❌ Error liking song:', err));
    });
});

// ====================== ارسال نظر با انتقال مستقیم به صفحه لاگین ======================
const commentForm = document.getElementById('commentForm');
const commentsContainer = document.querySelector('.comments-list');

if (commentForm) {
    commentForm.addEventListener('submit', function(e) {
        e.preventDefault();

        const formData = new FormData(this);
        const url = `/playlist/${currentPlaylistId}/comment/`;

        fetch(url, {
            method: 'POST',
            headers: {
                'X-CSRFToken': csrftoken,
            },
            body: formData
        })
        .then(response => response.text())
        .then(text => {
            // ریدایرکت سریع در صورت لاگین نبودن
            if (text.trim().startsWith('<!DOCTYPE') || text.trim().startsWith('<')) {
                window.location.href = '/account/login/';
                return;
            }
            const data = JSON.parse(text);
            if (data.status === 'success') {
                const newComment = document.createElement('div');
                newComment.className = 'comment persian';
                newComment.innerHTML = `
                    <div class="c1">
                        <span class="user-prefix">${data.username} :</span>
                        <bdi class="persian-text">${data.text}</bdi>
                    </div>
                `;
                commentsContainer.prepend(newComment);
                const textarea = commentForm.querySelector('.area');
                if (textarea) textarea.value = '';
            } else {
                alert('خطا: ' + JSON.stringify(data.errors || data.message));
            }
        })
        .catch(error => {
            console.error('❌ Error:', error);
        });
    });
}

// ====================== دکمه قفل ======================
const lockBtn = document.getElementById('lockBtn');
if (lockBtn) {
    let isLockedState = false;

    function ensureLockVisible() {
        if (lockBtn) {
            lockBtn.style.display = 'flex';
            lockBtn.style.visibility = 'visible';
            lockBtn.style.opacity = '1';
            lockBtn.style.pointerEvents = 'auto';
        }
    }

    lockBtn.addEventListener('click', function(e) {
    e.stopPropagation();
    e.preventDefault();
    ensureLockVisible();

    if (isLockedState) {
        // ===== آنلاک =====
        isLockedState = false;
        isLocked = false;
        lockBtn.innerHTML = '<i class="bx bx-lock-open"></i>';
        lockBtn.classList.remove('locked');
        lockBtn.style.background = 'rgba(0, 0, 0, 0.6)';

        // نمایش همه چیز
        if (window.innerWidth <= 1024) {
            if (player) player.classList.remove('hide-left');
            if (logo) logo.classList.remove('hide-logo');
            isPlayerHidden = false;
            if (!isSliderOpen) {
                clearTimeout(hideTimer);
                hideTimer = setTimeout(hidePlayerMobile, 3000); // اتوهید موبایل
            }
        } else {
            if (player) player.classList.remove('hide-left');
            if (slider) slider.classList.remove('hide-right');
            if (logo) logo.classList.remove('hide-logo');
            resetHideTimer(); // اتوهید دسکتاپ
        }
    } else {
        // ===== قفل =====
        isLockedState = true;
        isLocked = true;
        lockBtn.innerHTML = '<i class="bx bx-lock"></i>';
        lockBtn.classList.add('locked');
        lockBtn.style.background = 'rgba(255, 0, 0, 0.6)';

        // پنهان کردن همه چیز
        if (window.innerWidth <= 1024) {
            if (player) player.classList.add('hide-left');
            if (logo) logo.classList.add('hide-logo');
            isPlayerHidden = true;
            if (isSliderOpen) closeMobileSlider();
        } else {
            if (player) player.classList.add('hide-left');
            if (slider) slider.classList.add('hide-right');
            if (logo) logo.classList.add('hide-logo');
        }
        clearTimeout(hideTimer); // لغو هر تایمر اتوهید
    }
    setTimeout(ensureLockVisible, 50);
});

    function updateLockPosition() {
        if (!lockBtn) return;
        ensureLockVisible();
        if (window.innerWidth <= 1024) {
            lockBtn.style.position = 'fixed';
            lockBtn.style.top = '70px';
            lockBtn.style.left = '15px';
            lockBtn.style.right = 'auto';
            lockBtn.style.bottom = 'auto';
            lockBtn.style.width = '42px';
            lockBtn.style.height = '42px';
            lockBtn.style.fontSize = '22px';
            lockBtn.style.zIndex = '10002';
        } else {
            lockBtn.style.position = 'absolute';
            lockBtn.style.top = '30px';
            lockBtn.style.right = '100px';
            lockBtn.style.left = 'auto';
            lockBtn.style.bottom = 'auto';
            lockBtn.style.width = '50px';
            lockBtn.style.height = '50px';
            lockBtn.style.fontSize = '28px';
            lockBtn.style.zIndex = '10002';
        }
    }

    updateLockPosition();
    window.addEventListener('resize', updateLockPosition);

    setInterval(ensureLockVisible, 1000);
    document.addEventListener('click', function(e) {
        if (isLockedState && !e.target.closest('#lockBtn')) {
            e.preventDefault();
            e.stopPropagation();
        }
    }, true);
}


// ====================== صفحه‌ی خوش‌آمدگویی موبایل (با sessionStorage) ======================
const mobileLanding = document.getElementById('mobileLanding');
const continueBtn = document.getElementById('continueBtn');

function showLandingIfMobile() {
    const isMobileDevice = window.innerWidth <= 1024;
    // بررسی اینکه آیا در این جلسه قبلاً نمایش داده شده؟
    const alreadySeen = sessionStorage.getItem('landingSeen') === 'true';

    if (isMobileDevice && !alreadySeen) {
        mobileLanding.classList.add('show');
        mobileLanding.classList.remove('hide');
        document.body.style.overflow = 'hidden';
    } else {
        mobileLanding.classList.add('hide');
        mobileLanding.classList.remove('show');
        document.body.style.overflow = '';
    }
}

// نمایش صفحه در اولین بار (اگر موبایل باشد و دیده نشده باشد)
showLandingIfMobile();

// کلیک روی دکمه ادامه
continueBtn.addEventListener('click', function() {
    mobileLanding.classList.add('hide');
    mobileLanding.classList.remove('show');
    document.body.style.overflow = '';
    // ذخیره در sessionStorage تا در این جلسه دوباره نمایش داده نشود
    sessionStorage.setItem('landingSeen', 'true');
});

// در صورت تغییر سایز صفحه (ریسپانسیو)
window.addEventListener('resize', function() {
    const isMobileDevice = window.innerWidth <= 1024;
    const alreadySeen = sessionStorage.getItem('landingSeen') === 'true';
    if (isMobileDevice && !alreadySeen) {
        // اگر موبایل است و قبلاً در این جلسه دیده نشده، نمایش بده
        if (!mobileLanding.classList.contains('show') && !mobileLanding.classList.contains('hide')) {
            mobileLanding.classList.add('show');
            document.body.style.overflow = 'hidden';
        }
    } else {
        // اگر دسکتاپ شد یا قبلاً دیده شده، مخفی کن
        mobileLanding.classList.add('hide');
        mobileLanding.classList.remove('show');
        document.body.style.overflow = '';
    }
});

// (اختیاری) اگر کاربر روی پس‌زمینه کلیک کرد، کاری نکنید (فقط دکمه کار می‌کند)
mobileLanding.addEventListener('click', function(e) {
    if (e.target === mobileLanding) {
        // در صورت تمایل می‌توانید این بخش را فعال کنید:
        // اما پیشنهاد نمی‌شود چون کاربر ممکن است سهواً صفحه را ببندد
    }
});



console.log('✅ تمام سیستم‌ها بارگذاری شدند.');


