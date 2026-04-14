/* Milk Crop Shopify Theme JS */

// ===== ADD TO CART (AJAX) =====
async function addToCart(variantId, quantity = 1) {
  try {
    const res = await fetch('/cart/add.js', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({ id: variantId, quantity })
    });
    if (!res.ok) throw new Error('Failed to add to cart');
    const countRes = await fetch('/cart.js');
    const cart = await countRes.json();
    document.querySelectorAll('.header-cart-count').forEach(el => {
      el.textContent = cart.item_count;
      el.style.display = cart.item_count > 0 ? 'flex' : 'none';
    });
    showMcToast('✓ Added to cart!', 'success');
  } catch(e) {
    window.location.href = '/cart';
  }
}

// ===== DISCOUNT CODE =====
function applyDiscount() {
  const code = document.getElementById('discountCodeInput')?.value?.trim();
  if (!code) return;
  window.location.href = `/discount/${encodeURIComponent(code)}?redirect=/checkout`;
}

// ===== HERO SLIDER =====
class HeroSlider {
  constructor(el) {
    this.el = el;
    this.slides = el.querySelectorAll('.hero-slide');
    this.dots = el.querySelectorAll('.hero-dot');
    this.progressBar = el.querySelector('.hero-progress__bar');
    this.current = 0;
    this.duration = 5500;
    this.progress = 0;
    this.paused = false;
    this.animating = false;
    this.progressInterval = null;
    this.autoInterval = null;
    if (this.slides.length < 2) return;
    el.querySelector('.hero-nav-btn--prev')?.addEventListener('click', () => this.go(this.current - 1));
    el.querySelector('.hero-nav-btn--next')?.addEventListener('click', () => this.go(this.current + 1));
    this.dots.forEach((d, i) => d.addEventListener('click', () => this.go(i)));
    el.addEventListener('mouseenter', () => { this.paused = true; this.clearTimers(); });
    el.addEventListener('mouseleave', () => { this.paused = false; this.startTimers(); });
    // Swipe support
    let touchStartX = 0;
    let touchStartY = 0;
    el.addEventListener('touchstart', e => {
      touchStartX = e.changedTouches[0].screenX;
      touchStartY = e.changedTouches[0].screenY;
    }, { passive: true });
    el.addEventListener('touchend', e => {
      const diffX = touchStartX - e.changedTouches[0].screenX;
      const diffY = Math.abs(touchStartY - e.changedTouches[0].screenY);
      // Only register horizontal swipes (not vertical scrolls)
      if (Math.abs(diffX) > 50 && Math.abs(diffX) > diffY) {
        this.go(diffX > 0 ? this.current + 1 : this.current - 1);
      }
    }, { passive: true });
    this.startTimers();
  }

  isMobile() {
    return window.innerWidth < 1024;
  }

  go(rawIndex) {
    if (this.animating) return;
    const total = this.slides.length;
    const nextIdx = ((rawIndex % total) + total) % total;
    if (nextIdx === this.current) return;
    this.animating = true;

    const leaving = this.slides[this.current];
    const entering = this.slides[nextIdx];

    if (this.isMobile()) {
      // On mobile: simple instant switch (no translateX animation — CSS overrides it)
      leaving.classList.remove('active');
      entering.classList.add('active');
    } else {
      // Desktop: full translateX slide animation
      const fwd = ((nextIdx - this.current) + total) % total;
      const dir = fwd <= total / 2 ? 1 : -1;

      // Step 1: Clean all transition classes from entering slide
      entering.classList.remove('active', 'slide-exit-left', 'slide-exit-right', 'slide-from-left');

      // Step 2: Position entering slide off-screen in the correct direction
      if (dir < 0) {
        entering.classList.add('slide-from-left');
      }

      // Step 3: Force a reflow so the browser commits the starting off-screen position
      void entering.getBoundingClientRect();

      // Step 4: In the next paint frame, trigger the CSS transitions
      requestAnimationFrame(() => {
        leaving.classList.remove('active');
        leaving.classList.add(dir > 0 ? 'slide-exit-left' : 'slide-exit-right');
        entering.classList.remove('slide-from-left');
        entering.classList.add('active');
      });

      // Cleanup exit classes after transition completes
      setTimeout(() => {
        leaving.classList.remove('slide-exit-left', 'slide-exit-right');
      }, 800);
    }

    // Update dots
    this.dots[this.current]?.classList.remove('active');
    this.current = nextIdx;
    this.dots[this.current]?.classList.add('active');

    // Reset progress bar
    this.progress = 0;
    this.clearTimers();
    if (!this.paused) this.startTimers();

    setTimeout(() => { this.animating = false; }, this.isMobile() ? 50 : 800);
  }

  clearTimers() {
    clearInterval(this.progressInterval);
    clearInterval(this.autoInterval);
  }

  startTimers() {
    const step = 100 / (this.duration / 50);
    this.progressInterval = setInterval(() => {
      this.progress = Math.min(100, this.progress + step);
      if (this.progressBar) this.progressBar.style.width = this.progress + '%';
    }, 50);
    this.autoInterval = setInterval(() => this.go(this.current + 1), this.duration);
  }
}

// ===== FAQ ACCORDION =====
function initFaq() {
  document.querySelectorAll('.faq-item__q').forEach(btn => {
    btn.addEventListener('click', () => {
      const item = btn.closest('.faq-item');
      const wasOpen = item.classList.contains('open');
      document.querySelectorAll('.faq-item').forEach(i => i.classList.remove('open'));
      if (!wasOpen) item.classList.add('open');
    });
  });
}

// ===== GALLERY THUMBNAILS =====
function initGallery() {
  const gallery = document.querySelector('.product-gallery');
  if (!gallery) return;
  const main = gallery.querySelector('.product-gallery__main img');
  const thumbs = Array.from(gallery.querySelectorAll('.product-gallery__thumb'));
  if (!main || thumbs.length === 0) return;
  let current = Math.max(0, thumbs.findIndex(t => t.classList.contains('active')));
  let timer = null;
  const setImage = (idx) => {
    current = ((idx % thumbs.length) + thumbs.length) % thumbs.length;
    thumbs.forEach(t => t.classList.remove('active'));
    const thumb = thumbs[current];
    thumb.classList.add('active');
    main.src = thumb.dataset.src || thumb.querySelector('img')?.src || main.src;
  };
  const start = () => {
    if (thumbs.length < 2) return;
    clearInterval(timer);
    timer = setInterval(() => setImage(current + 1), 4500);
  };
  thumbs.forEach((thumb, idx) => {
    thumb.addEventListener('click', () => {
      setImage(idx);
      start();
    });
  });
  gallery.addEventListener('mouseenter', () => clearInterval(timer));
  gallery.addEventListener('mouseleave', start);
  start();
}

// ===== VARIANT SELECTOR =====
function initVariants() {
  const variants = window.MC_PRODUCT_VARIANTS || [];
  const selected = [];
  const money = (cents) => {
    if (window.Shopify?.formatMoney) return window.Shopify.formatMoney(cents, window.theme?.moneyFormat || '{{amount_with_currency}}');
    return `₹${(Number(cents || 0) / 100).toLocaleString('en-IN')}`;
  };
  const updateVariant = () => {
    if (!variants.length) return;
    const variant = variants.find(v => {
      return selected.every((value, index) => !value || v[`option${index + 1}`] === value);
    });
    if (!variant) return;
    const idInput = document.getElementById('SelectedVariantId');
    if (idInput) idInput.value = variant.id;
    const priceEl = document.querySelector('.product-info__price');
    if (priceEl) priceEl.textContent = money(variant.price);
    const compareEl = document.querySelector('.product-info__compare');
    if (compareEl && variant.compare_at_price) compareEl.textContent = money(variant.compare_at_price);
    const addBtn = document.querySelector('.product-add-btn');
    if (addBtn) {
      addBtn.disabled = !variant.available;
      addBtn.textContent = variant.available ? `🛒 Add to Cart — ${money(variant.price)}` : 'Sold Out';
    }
  };
  document.querySelectorAll('.variant-options').forEach(group => {
    group.querySelectorAll('.variant-option').forEach(btn => {
      if (btn.classList.contains('active')) selected[Number(btn.dataset.optionIndex || 0)] = btn.dataset.value;
      btn.addEventListener('click', () => {
        group.querySelectorAll('.variant-option').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        selected[Number(btn.dataset.optionIndex || 0)] = btn.dataset.value;
        updateVariant();
      });
    });
  });
}

// ===== QTY SELECTOR =====
function initQty() {
  document.querySelectorAll('.qty-selector').forEach(sel => {
    const display = sel.querySelector('.qty-display');
    const hidden = document.querySelector('.qty-hidden');
    const sync = () => { if (hidden && display) hidden.value = display.textContent; };
    sel.querySelector('.qty-btn--minus')?.addEventListener('click', () => {
      let v = parseInt(display.textContent);
      if (v > 1) display.textContent = v - 1;
      sync();
    });
    sel.querySelector('.qty-btn--plus')?.addEventListener('click', () => {
      let v = parseInt(display.textContent);
      display.textContent = v + 1;
      sync();
    });
  });
}

// ===== MOBILE NAV =====
function initMobileNav() {
  const btn = document.querySelector('#mobile-menu-toggle');
  const nav = document.querySelector('#mobile-nav');
  const header = document.querySelector('.site-header');
  if (!btn || !nav) return;

  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    const isOpen = nav.classList.toggle('open');
    btn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    // Update hamburger icon to X when open
    if (isOpen) {
      btn.innerHTML = '<svg width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>';
    } else {
      btn.innerHTML = '<svg width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>';
    }
  });

  // Close when clicking a link in the nav
  nav.querySelectorAll('a').forEach(a => {
    a.addEventListener('click', () => {
      nav.classList.remove('open');
      btn.setAttribute('aria-expanded', 'false');
      btn.innerHTML = '<svg width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>';
    });
  });

  // Close when clicking outside
  document.addEventListener('click', (e) => {
    if (!header.contains(e.target)) {
      nav.classList.remove('open');
      btn.setAttribute('aria-expanded', 'false');
    }
  });
}

// ===== FILTER BUTTONS =====
function initFilters() {
  document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const filter = btn.dataset.filter;
      document.querySelectorAll('.product-card-wrap').forEach(card => {
        if (filter === 'all' || card.dataset.category === filter) {
          card.style.display = '';
        } else {
          card.style.display = 'none';
        }
      });
      const count = document.querySelectorAll('.product-card-wrap:not([style*="display: none"])').length;
      const countEl = document.querySelector('.products-count');
      if (countEl) countEl.textContent = `Showing ${count} product${count === 1 ? '' : 's'}`;
    });
  });
}

// ===== SCROLL ANIMATION =====
function initScrollAnims() {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        e.target.classList.add('fade-in-done');
        observer.unobserve(e.target);
      }
    });
  }, { rootMargin: '-50px' });
  document.querySelectorAll('.fade-in').forEach(el => observer.observe(el));
}

// ===== TRACK ORDER FORM =====
function initTrackOrder() {
  const form = document.querySelector('#track-order-form');
  if (!form) return;
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const orderId = form.querySelector('[name="order_id"]').value.trim();
    const phone = form.querySelector('[name="phone"]').value.trim();
    if (!orderId || !phone) { alert('Please fill in all fields.'); return; }
    const msg = encodeURIComponent(`Hi, I'd like to track my order #${orderId}. My phone is ${phone}.`);
    window.open(`https://wa.me/918096669552?text=${msg}`, '_blank');
  });
}

// ===== HEADER SCROLL EFFECT =====
function initHeaderScroll() {
  const header = document.querySelector('.site-header');
  if (!header) return;
  window.addEventListener('scroll', () => {
    if (window.scrollY > 80) {
      header.classList.add('scrolled');
    } else {
      header.classList.remove('scrolled');
    }
  }, { passive: true });
}

function getMcApiBase() {
  return (window.MC_API_URL || '').trim().replace(/\/+$/, '').replace(/\/api$/i, '');
}

function resolveMcAsset(url) {
  if (!url) return '';
  if (/^https?:\/\//i.test(url)) return url;
  const apiBase = getMcApiBase();
  if (url.startsWith('/api/') && apiBase) return `${apiBase}${url}`;
  return url;
}

function formatMcRupee(value) {
  const number = Number(value || 0);
  return `₹${Number.isInteger(number) ? number.toLocaleString('en-IN') : number.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
}

function escapeMcHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderMcBackendProduct(product, index) {
  const price = Number(product.variants?.[0]?.price ?? product.price ?? 0);
  const originalPrice = Number(product.originalPrice ?? 0);
  const discount = originalPrice > price ? Math.round(((originalPrice - price) / originalPrice) * 100) : 0;
  const image = resolveMcAsset(product.imageUrl || product.imageGallery?.[0] || '');
  const rating = Number(product.rating || 4.9);
  const reviewCount = Number(product.reviewCount || 0);
  const weights = Array.isArray(product.weightOptions) ? product.weightOptions : [];
  const productName = escapeMcHtml(product.name || 'Milk Crop Product');
  const category = escapeMcHtml(product.category || 'ghee');
  const message = encodeURIComponent(`Hi, I'd like to order ${product.name || 'Milk Crop Ghee'}`);
  const waNumber = window.MC_WA_NUMBER || '918096669552';
  return `
    <div class="product-card-wrap mc-backend-product-card" data-category="${category}" style="animation-delay:${index * 0.08}s;">
      <article class="product-card fade-in" style="display:flex;flex-direction:column;">
        <div class="product-card__image">
          ${image ? `<img src="${escapeMcHtml(image)}" alt="${productName}" loading="lazy">` : `<div style="width:100%;height:100%;background:linear-gradient(135deg,#fef9c3,#fde68a);display:flex;align-items:center;justify-content:center;font-size:3rem;">🫙</div>`}
          ${discount > 0 ? `<span class="product-card__badge product-card__badge--off">${discount}% OFF</span>` : ''}
          ${product.featured ? `<span class="product-card__badge" style="${discount > 0 ? 'top:2.25rem;' : ''}background:#1a4a30;">BESTSELLER</span>` : ''}
        </div>
        <div class="product-card__body">
          <div class="product-card__title">${productName}</div>
          <div class="product-card__subtitle">Milk Crop Farm • Bilona Method</div>
          <div class="product-card__price-row">
            <span class="product-card__price">${formatMcRupee(price)}</span>
            ${originalPrice > price ? `<span class="product-card__price-compare">${formatMcRupee(originalPrice)}</span>` : ''}
          </div>
          <div class="product-card__rating">
            <span class="product-card__stars">★★★★★</span>
            <span>${rating.toFixed(1)} (${reviewCount} reviews)</span>
          </div>
          ${weights.length ? `<div style="display:flex;gap:0.35rem;flex-wrap:wrap;margin-bottom:0.75rem;">${weights.map(w => `<span style="font-size:0.7rem;border:1px solid #fcd34d;color:#6b7280;padding:0.1rem 0.5rem;border-radius:999px;">${escapeMcHtml(w)}</span>`).join('')}</div>` : ''}
          <a class="product-card__btn" href="https://wa.me/${waNumber}?text=${message}" target="_blank" rel="noopener" style="display:block;text-align:center;text-decoration:none;line-height:normal;padding:0.65rem;">Order Now</a>
        </div>
      </article>
    </div>
  `;
}

async function initBackendBranding() {
  const apiBase = getMcApiBase();
  if (!apiBase) return;
  try {
    const res = await fetch(`${apiBase}/api/settings/public`, { headers: { Accept: 'application/json' } });
    if (!res.ok) return;
    const settings = await res.json();
    const logo = resolveMcAsset(settings.logo_url);
    const banner = resolveMcAsset(settings.banner_url);
    if (logo) {
      document.querySelectorAll('.header-logo__img').forEach(img => { img.src = logo; });
    }
    if (banner) {
      const firstHeroImage = document.querySelector('.hero-slide.active .hero-slide__img, .hero-slide .hero-slide__img');
      if (firstHeroImage) firstHeroImage.src = banner;
    }
  } catch(e) {}
}

async function initBackendProducts() {
  const apiBase = getMcApiBase();
  const grids = document.querySelectorAll('[data-mc-backend-products]');
  const source = (window.MC_PRODUCT_SOURCE || 'shopify').toLowerCase();
  if (!apiBase || !grids.length || source === 'shopify') return;

  await Promise.all(Array.from(grids).map(async (grid) => {
    const section = grid.closest('section') || grid.parentElement;
    const loading = section?.querySelector('[data-mc-backend-loading]');
    const fallback = section?.querySelector('[data-mc-products-fallback]');
    const featured = grid.dataset.featured === 'true';
    const limit = Number(grid.dataset.limit || 0);
    const url = `${apiBase}/api/products${featured ? '?featured=true' : ''}`;

    try {
      if (loading) loading.style.display = 'block';
      const res = await fetch(url, { headers: { Accept: 'application/json' } });
      if (!res.ok) throw new Error('Products API failed');
      let products = await res.json();
      if (!Array.isArray(products) || products.length === 0) return;
      if (limit > 0) products = products.slice(0, limit);
      grid.innerHTML = products.map(renderMcBackendProduct).join('');
      grid.style.display = '';
      if (fallback) fallback.style.display = 'none';
      const countEl = section?.querySelector('.products-count');
      if (countEl) countEl.textContent = `Showing ${products.length} product${products.length === 1 ? '' : 's'}`;
      initScrollAnims();
    } catch(e) {
      if (fallback) fallback.style.display = '';
    } finally {
      if (loading) loading.style.display = 'none';
    }
  }));
}

// ===== TOAST NOTIFICATION =====
function showMcToast(message, type = 'success') {
  const toast = document.getElementById('mc-toast');
  if (!toast) return;
  toast.textContent = message;
  toast.className = `mc-toast mc-toast--${type}`;
  // Force reflow then add show
  void toast.offsetHeight;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 3000);
}

// ===== OTP LOGIN POPUP =====
function initLoginPopup() {
  const DISMISSED_KEY = 'mc_login_dismissed';
  const USER_KEY = 'milkcrop_user';
  const DELAY_MS = 3500;

  // Don't show if disabled in settings
  if (window.MC_POPUP_ENABLED === false) return;

  // Don't show if user is already logged in
  try {
    const storedUser = localStorage.getItem(USER_KEY);
    if (storedUser) {
      updateUserUI(JSON.parse(storedUser));
      return;
    }
  } catch(e) {}

  // Don't show if dismissed in this session
  if (sessionStorage.getItem(DISMISSED_KEY)) return;

  const overlay = document.getElementById('mc-login-popup');
  if (!overlay) return;

  // Elements
  const closeBtn = document.getElementById('mc-popup-close');
  const guestBtn = document.getElementById('mc-guest-btn');
  const phoneInput = document.getElementById('mc-phone-input');
  const sendOtpBtn = document.getElementById('mc-send-otp-btn');
  const stepPhone = document.getElementById('mc-step-phone');
  const stepOtp = document.getElementById('mc-step-otp');
  const otpPhoneDisplay = document.getElementById('mc-otp-phone-display');
  const testOtpBanner = document.getElementById('mc-test-otp-banner');
  const testOtpValue = document.getElementById('mc-test-otp-value');
  const otpBoxes = document.querySelectorAll('#mc-otp-boxes .mc-popup__otp-box');
  const verifyBtn = document.getElementById('mc-verify-btn');
  const changeNumBtn = document.getElementById('mc-change-num-btn');
  const resendBtn = document.getElementById('mc-resend-btn');

  let currentPhone = '';
  let resendTimer = 0;
  let resendInterval = null;

  function dismiss() {
    sessionStorage.setItem(DISMISSED_KEY, '1');
    overlay.classList.remove('visible');
  }

  function showPopup() {
    overlay.classList.add('visible');
    setTimeout(() => phoneInput.focus(), 450);
  }

  function setStep(step) {
    if (step === 'phone') {
      stepPhone.classList.remove('mc-popup__step--hidden');
      stepOtp.classList.add('mc-popup__step--hidden');
      phoneInput.focus();
    } else {
      stepPhone.classList.add('mc-popup__step--hidden');
      stepOtp.classList.remove('mc-popup__step--hidden');
      otpBoxes[0].focus();
    }
  }

  function startResendTimer() {
    resendTimer = 30;
    resendBtn.disabled = true;
    resendBtn.textContent = `Resend in ${resendTimer}s`;
    resendInterval = setInterval(() => {
      resendTimer--;
      resendBtn.textContent = resendTimer > 0 ? `Resend in ${resendTimer}s` : 'Resend OTP';
      if (resendTimer <= 0) {
        resendBtn.disabled = false;
        clearInterval(resendInterval);
      }
    }, 1000);
  }

  async function sendOtp(phone) {
    const apiUrl = (window.MC_API_URL || '').trim().replace(/\/$/, '');
    if (!apiUrl) {
      showMcToast('API not configured — contact site admin', 'error');
      return false;
    }
    try {
      const res = await fetch(`${apiUrl}/api/auth/send-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone })
      });
      const data = await res.json();
      if (!res.ok) {
        showMcToast(data.error || 'Failed to send OTP', 'error');
        return false;
      }
      if (data.testOtp) {
        testOtpValue.textContent = data.testOtp;
        testOtpBanner.style.display = 'block';
      } else {
        testOtpBanner.style.display = 'none';
      }
      return true;
    } catch(e) {
      showMcToast('Network error. Please try again.', 'error');
      return false;
    }
  }

  async function verifyOtp(phone, otp) {
    const apiUrl = (window.MC_API_URL || '').trim().replace(/\/$/, '');
    if (!apiUrl) {
      showMcToast('API not configured — contact site admin', 'error');
      return false;
    }
    try {
      const res = await fetch(`${apiUrl}/api/auth/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, otp })
      });
      const data = await res.json();
      if (!res.ok) {
        showMcToast(data.error || 'OTP verification failed', 'error');
        return false;
      }
      return true;
    } catch(e) {
      showMcToast('Network error. Please try again.', 'error');
      return false;
    }
  }

  function updateUserUI(user) {
    // Update account icon
    const accountLink = document.querySelector('.header-icon-btn[href*="account"]');
    if (accountLink && user) {
      const initials = (user.name || user.phone || '').slice(0, 2).toUpperCase();
      accountLink.innerHTML = `<div style="width:1.75rem;height:1.75rem;border-radius:50%;background:#f5c842;display:flex;align-items:center;justify-content:center;font-size:0.7rem;font-weight:900;color:#111;">${initials}</div>`;
    }
    // Update mobile nav account text
    const mobileAccountText = document.getElementById('mc-mobile-account-text');
    const mobileAccountBadge = document.getElementById('mc-mobile-account-badge');
    if (mobileAccountText && user) {
      mobileAccountText.textContent = `My Account (${user.name || user.phone})`;
    }
    if (mobileAccountBadge && user) {
      mobileAccountBadge.style.display = 'inline';
    }
  }

  // Phone input validation → enable/disable send button
  phoneInput.addEventListener('input', () => {
    const val = phoneInput.value.replace(/\D/g, '');
    phoneInput.value = val.slice(0, 10);
    sendOtpBtn.disabled = !/^[6-9]\d{9}$/.test(val);
  });

  phoneInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !sendOtpBtn.disabled) sendOtpBtn.click();
  });

  // Send OTP button
  sendOtpBtn.addEventListener('click', async () => {
    const phone = phoneInput.value.trim();
    if (!/^[6-9]\d{9}$/.test(phone)) {
      showMcToast('Enter a valid 10-digit mobile number', 'error');
      return;
    }
    sendOtpBtn.disabled = true;
    sendOtpBtn.innerHTML = '<span class="mc-spinner"></span> Sending OTP…';

    const ok = await sendOtp(phone);
    sendOtpBtn.innerHTML = '<svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg> Get OTP on WhatsApp';
    sendOtpBtn.disabled = false;

    if (ok) {
      currentPhone = phone;
      otpPhoneDisplay.textContent = `+91 ${phone}`;
      // Clear OTP boxes
      otpBoxes.forEach(b => { b.value = ''; b.classList.remove('filled'); });
      updateVerifyBtn();
      startResendTimer();
      setStep('otp');
      showMcToast('OTP sent to your WhatsApp!', 'success');
    }
  });

  // OTP boxes navigation
  otpBoxes.forEach((box, idx) => {
    box.addEventListener('input', (e) => {
      const val = e.target.value.replace(/\D/g, '');
      box.value = val.slice(-1); // Only keep last digit
      if (val) {
        box.classList.add('filled');
        if (idx < otpBoxes.length - 1) otpBoxes[idx + 1].focus();
      } else {
        box.classList.remove('filled');
      }
      updateVerifyBtn();
    });

    box.addEventListener('keydown', (e) => {
      if (e.key === 'Backspace') {
        if (!box.value && idx > 0) {
          otpBoxes[idx - 1].value = '';
          otpBoxes[idx - 1].classList.remove('filled');
          otpBoxes[idx - 1].focus();
          updateVerifyBtn();
        }
      }
      if (e.key === 'Enter') verifyBtn.click();
    });

    // Paste handler: distribute digits across boxes
    box.addEventListener('paste', (e) => {
      e.preventDefault();
      const pasted = (e.clipboardData || window.clipboardData).getData('text').replace(/\D/g, '');
      if (pasted.length >= 6) {
        otpBoxes.forEach((b, i) => {
          b.value = pasted[i] || '';
          if (b.value) b.classList.add('filled'); else b.classList.remove('filled');
        });
        otpBoxes[Math.min(5, pasted.length - 1)].focus();
        updateVerifyBtn();
      }
    });
  });

  function updateVerifyBtn() {
    const code = Array.from(otpBoxes).map(b => b.value).join('');
    verifyBtn.disabled = code.length < 6;
  }

  // Verify OTP button
  verifyBtn.addEventListener('click', async () => {
    const code = Array.from(otpBoxes).map(b => b.value).join('');
    if (code.length < 6) { showMcToast('Enter the 6-digit OTP', 'error'); return; }

    verifyBtn.disabled = true;
    verifyBtn.innerHTML = '<span class="mc-spinner"></span> Verifying…';

    const ok = await verifyOtp(currentPhone, code);

    verifyBtn.innerHTML = '<svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg> Verify & Sign In';
    verifyBtn.disabled = false;

    if (ok) {
      const user = { phone: currentPhone, name: '', email: '', address: '', city: '', state: '', pincode: '' };
      localStorage.setItem('milkcrop_user', JSON.stringify(user));
      updateUserUI(user);
      showMcToast('Welcome to Milk Crop! 🎉', 'success');
      dismiss();
    }
  });

  // Change number → back to phone step
  changeNumBtn.addEventListener('click', () => {
    clearInterval(resendInterval);
    setStep('phone');
  });

  // Resend OTP
  resendBtn.addEventListener('click', async () => {
    if (resendBtn.disabled) return;
    resendBtn.disabled = true;
    const ok = await sendOtp(currentPhone);
    if (ok) {
      otpBoxes.forEach(b => { b.value = ''; b.classList.remove('filled'); });
      updateVerifyBtn();
      startResendTimer();
      showMcToast('OTP resent!', 'success');
    } else {
      resendBtn.disabled = false;
    }
  });

  // Dismiss buttons
  closeBtn.addEventListener('click', dismiss);
  guestBtn.addEventListener('click', dismiss);

  // Close on backdrop click (not on popup card)
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) dismiss();
  });

  // Show after 3.5s delay
  setTimeout(showPopup, DELAY_MS);
}

// ===== INIT =====
document.addEventListener('DOMContentLoaded', () => {
  const slider = document.querySelector('.hero-slider');
  if (slider) new HeroSlider(slider);
  initFaq();
  initGallery();
  initVariants();
  initQty();
  initMobileNav();
  initFilters();
  initScrollAnims();
  initTrackOrder();
  initHeaderScroll();
  initBackendBranding();
  initBackendProducts();
  initLoginPopup();
});
