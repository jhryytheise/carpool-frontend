/**
 * 城际拼车 - Frontend Logic
 * Angangxi ⇄ Qiqihar
 */

const API_BASE = 'https://lucky-violet-2a8d.j-a25.workers.dev/api';

// ─── State ──────────────────────────────────────────────────
let currentDriverRoute = '';
let currentPassengerRoute = '';
let selectedTime = null;

// Time picker state
let tpYear, tpMonth, tpDay, tpHour, tpMinute;
const TP_ITEM_H = 36; // height of each wheel item in px

const ROUTE_LABELS = {
    'angangxi_to_qiqihar': '昂昂溪 → 齐齐哈尔',
    'qiqihar_to_angangxi': '齐齐哈尔 → 昂昂溪'
};

// ─── Navigation ─────────────────────────────────────────────
function showPage(pageId) {
    const pages = document.querySelectorAll('.page');
    pages.forEach(p => {
        p.classList.remove('active');
        p.style.transform = 'translateX(100%)';
    });

    const target = document.getElementById('page-' + pageId);
    target.style.transform = 'translateX(0)';
    target.classList.add('active');
}

// ─── Driver Flow ────────────────────────────────────────────
function selectDriverRoute(route) {
    currentDriverRoute = route;
    document.getElementById('driver-route-badge').textContent = ROUTE_LABELS[route];
    document.getElementById('driver-phone').value = '';
    document.getElementById('driver-plate').value = '';
    selectedTime = null;
    document.getElementById('time-display-text').textContent = '请选择出发时间';
    document.getElementById('time-display').classList.remove('has-value');
    showPage('driver-form');
}

async function publishTrip() {
    const phone = document.getElementById('driver-phone').value.trim();
    const plateSuffix = document.getElementById('driver-plate').value.trim().toUpperCase();

    if (!plateSuffix) {
        showToast('请输入车牌号后5位');
        return;
    }

    if (!/^[A-Za-z0-9]{5,6}$/.test(plateSuffix)) {
        showToast('车牌号后5位或6位（字母和数字）');
        return;
    }

    const plate = '黑B·' + plateSuffix;

    if (!phone) {
        showToast('请输入电话号码');
        return;
    }

    if (!/^1[3-9]\d{9}$/.test(phone)) {
        showToast('请输入正确的手机号码');
        return;
    }

    if (!selectedTime) {
        showToast('请选择出发时间');
        return;
    }

    const timeStr = formatDateTime(selectedTime);

    showLoading(true);

    try {
        const resp = await fetch(API_BASE + '/drivers', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                phone: phone,
                plate: plate,
                route: currentDriverRoute,
                departure_time: timeStr
            })
        });

        const data = await resp.json();

        if (resp.ok) {
            showToast('✅ 发布成功！');
            setTimeout(() => showPage('home'), 1200);
        } else {
            showToast(data.error || '发布失败');
        }
    } catch (e) {
        showToast('网络错误，请重试');
    } finally {
        showLoading(false);
    }
}

// ─── Passenger Flow ─────────────────────────────────────────
async function selectPassengerRoute(route) {
    currentPassengerRoute = route;
    document.getElementById('passenger-route-badge').textContent = ROUTE_LABELS[route];
    showPage('passenger-list');

    const listEl = document.getElementById('driver-list');
    listEl.innerHTML = '<div class="empty-state"><div class="loading-spinner" style="margin:0 auto;border-top-color:#007AFF;"></div><p style="margin-top:16px;">正在加载...</p></div>';

    try {
        const resp = await fetch(API_BASE + '/drivers?route=' + encodeURIComponent(route));
        const drivers = await resp.json();

        if (!resp.ok) {
            listEl.innerHTML = '<div class="empty-state"><h3>加载失败</h3><p>' + (drivers.error || '请稍后重试') + '</p></div>';
            return;
        }

        if (drivers.length === 0) {
            listEl.innerHTML = `
                <div class="empty-state">
                    <svg width="64" height="64" viewBox="0 0 64 64" fill="none">
                        <circle cx="32" cy="32" r="28" stroke="#8E8E93" stroke-width="2"/>
                        <path d="M22 28C22 28 26 24 32 24C38 24 42 28 42 28" stroke="#8E8E93" stroke-width="2" stroke-linecap="round"/>
                        <circle cx="25" cy="36" r="3" fill="#8E8E93"/>
                        <circle cx="39" cy="36" r="3" fill="#8E8E93"/>
                    </svg>
                    <h3>暂无司机</h3>
                    <p>当前路线还没有司机发布行程<br>请稍后再来看看</p>
                </div>
            `;
            return;
        }

        listEl.innerHTML = drivers.map(d => `
            <div class="driver-card">
                <div class="driver-avatar">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                        <path d="M12 12C14.21 12 16 10.21 16 8C16 5.79 14.21 4 12 4C9.79 4 8 5.79 8 8C8 10.21 9.79 12 12 12ZM12 14C9.33 14 4 15.34 4 18V20H20V18C20 15.34 14.67 14 12 14Z" fill="white"/>
                    </svg>
                </div>
                <div class="driver-info">
                    <div class="driver-plate">${d.plate || ''}</div>
                    <div class="driver-phone">
                        <a href="tel:${d.phone}">${formatPhone(d.phone)}</a>
                    </div>
                    <div class="driver-time">
                        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                            <circle cx="7" cy="7" r="6" stroke="#8E8E93" stroke-width="1.2" fill="none"/>
                            <path d="M7 3.5V7L9.5 8.75" stroke="#8E8E93" stroke-width="1.2" stroke-linecap="round"/>
                        </svg>
                        ${formatDisplayTime(d.departure_time)}
                    </div>
                </div>
                <button class="driver-call" onclick="window.location.href='tel:${d.phone}'">
                    <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                        <path d="M2 3C2 2.45 2.45 2 3 2H6.5L8.5 7L6.5 8.5C7.57 10.57 9.43 12.43 11.5 13.5L13 11.5L18 13.5V17C18 17.55 17.55 18 17 18C9.27 18 2 10.73 2 3Z" fill="white"/>
                    </svg>
                </button>
            </div>
        `).join('');

    } catch (e) {
        listEl.innerHTML = '<div class="empty-state"><h3>网络错误</h3><p>无法连接到服务器</p></div>';
    }
}

// ─── Time Picker (iOS Alarm Wheel Style) ─────────────────────
const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

function openTimePicker() {
    const now = new Date();
    tpYear = now.getFullYear();
    tpMonth = now.getMonth() + 1;
    tpDay = now.getDate();
    tpHour = now.getHours();
    tpMinute = Math.floor(now.getMinutes() / 5) * 5;

    if (selectedTime) {
        tpYear = selectedTime.getFullYear();
        tpMonth = selectedTime.getMonth() + 1;
        tpDay = selectedTime.getDate();
        tpHour = selectedTime.getHours();
        tpMinute = selectedTime.getMinutes();
    }

    updateDateDisplay();
    buildWheel('tp-wheel-hour-inner', 24, tpHour, v => { tpHour = v; });
    buildWheel('tp-wheel-min-inner', 12, Math.round(tpMinute / 5), v => { tpMinute = v * 5; }, true);
    document.getElementById('time-picker-modal').classList.add('show');
}

function closeTimePicker(e) {
    if (e && e.target !== e.currentTarget) return;
    document.getElementById('time-picker-modal').classList.remove('show');
}

function updateDateDisplay() {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const target = new Date(tpYear, tpMonth - 1, tpDay);
    const diff = Math.round((target - today) / 86400000);

    let label;
    if (diff === 0) label = '今天';
    else if (diff === 1) label = '明天';
    else if (diff === 2) label = '后天';
    else label = `${tpMonth}月${tpDay}日`;

    document.getElementById('tp-date-display').textContent =
        label + ' · ' + WEEKDAYS[new Date(tpYear, tpMonth - 1, tpDay).getDay()];
}

function cycleDate() {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const current = new Date(tpYear, tpMonth - 1, tpDay);
    const diff = Math.round((current - today) / 86400000);
    const nextDiff = (diff + 1) % 3;
    const next = new Date(today.getTime() + nextDiff * 86400000);
    tpYear = next.getFullYear();
    tpMonth = next.getMonth() + 1;
    tpDay = next.getDate();
    updateDateDisplay();
}

// iOS-style infinite wheel implementation
function buildWheel(containerId, count, selectedIndex, onChange, isMinute) {
    const container = document.getElementById(containerId);
    const wheelEl = container.parentElement;
    const WHEEL_H = 216;
    const CENTER_OFFSET = (WHEEL_H - TP_ITEM_H) / 2;
    const REPEATS = 100; // how many times to repeat the values
    const MID = Math.floor(REPEATS / 2); // middle repeat offset

    // Build items: repeat the full set REPEATS times
    let html = '';
    const totalItems = count * REPEATS;
    for (let r = 0; r < REPEATS; r++) {
        for (let i = 0; i < count; i++) {
            let val;
            if (isMinute) {
                val = String(i * 5).padStart(2, '0');
            } else {
                val = String(i).padStart(2, '0');
            }
            const globalIdx = r * count + i;
            const sel = (i === selectedIndex && r === MID) ? ' selected' : '';
            html += `<div class="tp-wheel-item${sel}" data-idx="${i}" data-global="${globalIdx}">${val}</div>`;
        }
    }
    container.innerHTML = html;

    // Position at the middle repeat, centered on selectedIndex
    let globalIndex = MID * count + selectedIndex;
    let curOffset = CENTER_OFFSET - globalIndex * TP_ITEM_H;
    container.style.transition = 'none';
    container.style.transform = `translateY(${curOffset}px)`;

    let curValIndex = selectedIndex;
    let startY = 0, startOffset = 0, lastY = 0, lastTime = 0, velocity = 0;
    let isDragging = false;

    function snapToGlobal(gIdx) {
        globalIndex = gIdx;
        curValIndex = ((gIdx % count) + count) % count;
        curOffset = CENTER_OFFSET - gIdx * TP_ITEM_H;
        container.style.transition = 'transform 0.25s cubic-bezier(0.2, 0.8, 0.2, 1)';
        container.style.transform = `translateY(${curOffset}px)`;

        container.querySelectorAll('.tp-wheel-item').forEach(el => {
            el.classList.toggle('selected', parseInt(el.dataset.idx) === curValIndex);
        });

        if (onChange) onChange(curValIndex);
    }

    function snapToVal(valIdx) {
        // Re-center to middle repeat to avoid drifting to edges
        globalIndex = MID * count + valIdx;
        curValIndex = valIdx;
        curOffset = CENTER_OFFSET - globalIndex * TP_ITEM_H;
        container.style.transition = 'transform 0.25s cubic-bezier(0.2, 0.8, 0.2, 1)';
        container.style.transform = `translateY(${curOffset}px)`;

        container.querySelectorAll('.tp-wheel-item').forEach(el => {
            el.classList.toggle('selected', parseInt(el.dataset.idx) === valIdx);
        });

        if (onChange) onChange(valIdx);
    }

    // Cleanup previous listeners
    if (wheelEl._cleanup) wheelEl._cleanup();
    const ac = new AbortController();
    const sig = ac.signal;

    wheelEl.addEventListener('touchstart', e => {
        e.preventDefault();
        isDragging = true;
        startY = e.touches[0].clientY;
        lastY = startY;
        lastTime = Date.now();
        startOffset = curOffset;
        velocity = 0;
        container.style.transition = 'none';
    }, { passive: false, signal: sig });

    wheelEl.addEventListener('touchmove', e => {
        if (!isDragging) return;
        e.preventDefault();
        const y = e.touches[0].clientY;
        const dy = y - startY;
        const now = Date.now();
        const dt = now - lastTime;
        if (dt > 0) velocity = (y - lastY) / dt;
        lastY = y;
        lastTime = now;
        curOffset = startOffset + dy;
        container.style.transform = `translateY(${curOffset}px)`;
    }, { passive: false, signal: sig });

    wheelEl.addEventListener('touchend', () => {
        if (!isDragging) return;
        isDragging = false;
        let targetOffset = curOffset + velocity * 150;
        let targetGlobal = Math.round((CENTER_OFFSET - targetOffset) / TP_ITEM_H);
        targetGlobal = Math.max(0, Math.min(totalItems - 1, targetGlobal));
        snapToGlobal(targetGlobal);
    }, { signal: sig });

    wheelEl.addEventListener('mousedown', e => {
        isDragging = true;
        startY = e.clientY;
        lastY = startY;
        lastTime = Date.now();
        startOffset = curOffset;
        velocity = 0;
        container.style.transition = 'none';
        e.preventDefault();
    }, { signal: sig });

    document.addEventListener('mousemove', e => {
        if (!isDragging) return;
        const y = e.clientY;
        const dy = y - startY;
        const now = Date.now();
        const dt = now - lastTime;
        if (dt > 0) velocity = (y - lastY) / dt;
        lastY = y;
        lastTime = now;
        curOffset = startOffset + dy;
        container.style.transform = `translateY(${curOffset}px)`;
    }, { signal: sig });

    document.addEventListener('mouseup', () => {
        if (!isDragging) return;
        isDragging = false;
        let targetOffset = curOffset + velocity * 150;
        let targetGlobal = Math.round((CENTER_OFFSET - targetOffset) / TP_ITEM_H);
        targetGlobal = Math.max(0, Math.min(totalItems - 1, targetGlobal));
        snapToGlobal(targetGlobal);
    }, { signal: sig });

    wheelEl.addEventListener('wheel', e => {
        e.preventDefault();
        const dir = e.deltaY > 0 ? 1 : -1;
        snapToVal(((curValIndex + dir) % count + count) % count);
    }, { passive: false, signal: sig });

    container.addEventListener('click', e => {
        const item = e.target.closest('.tp-wheel-item');
        if (!item) return;
        const idx = parseInt(item.dataset.idx);
        if (idx >= 0 && idx < count) snapToVal(idx);
    }, { signal: sig });

    wheelEl._cleanup = () => ac.abort();
}

function confirmTime() {
    tpMinute = Math.round(tpMinute / 5) * 5;
    if (tpMinute >= 60) { tpMinute = 0; tpHour = (tpHour + 1) % 24; }

    selectedTime = new Date(tpYear, tpMonth - 1, tpDay, tpHour, tpMinute);

    const display = `${tpYear}-${String(tpMonth).padStart(2,'0')}-${String(tpDay).padStart(2,'0')} ${String(tpHour).padStart(2,'0')}:${String(tpMinute).padStart(2,'0')}`;
    document.getElementById('time-display-text').textContent = display;
    document.getElementById('time-display').classList.add('has-value');

    closeTimePicker();
}

// ─── Helpers ────────────────────────────────────────────────
function formatPhone(phone) {
    if (phone.length === 11) {
        return phone.slice(0, 3) + ' ' + phone.slice(3, 7) + ' ' + phone.slice(7);
    }
    return phone;
}

function formatDateTime(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    const h = String(date.getHours()).padStart(2, '0');
    const min = String(date.getMinutes()).padStart(2, '0');
    return `${y}-${m}-${d} ${h}:${min}`;
}

function formatDisplayTime(timeStr) {
    // Parse "2026-08-14 14:30" format
    const parts = timeStr.split(' ');
    if (parts.length === 2) {
        const dateParts = parts[0].split('-');
        const timeParts = parts[1].split(':');
        return `${dateParts[1]}月${dateParts[2]}日 ${timeParts[0]}:${timeParts[1]}`;
    }
    return timeStr;
}

function showToast(msg) {
    const toast = document.getElementById('toast');
    toast.textContent = msg;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 2000);
}

function showLoading(show) {
    document.getElementById('loading').classList.toggle('show', show);
}

// ─── Init ───────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
    showPage('home');
});
