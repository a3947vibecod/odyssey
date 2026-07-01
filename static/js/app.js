let currentPath = '.';
let currentView = 'files';
let dragState = null;
let showSystem = false;
let dragFileInfo = null;
let currentLang = 'ru';

// ========== I18N ==========
const LANGS = {
    ru: { name: 'ОДИССЕЙ', nav: 'НАВИГАЦИЯ', files: 'Файлы', thoughts: 'Мои мысли', disks: 'ДИСКИ', search: 'ПОИСК', searchPlaceholder: 'Найти файлы...', recent: 'НЕДАВНИЕ', system: 'Системные', preview: 'ПРЕДПРОСМОТР', ready: 'ГОТОВ', scanning: 'СКАНИРОВАНИЕ', elements: 'ЭЛЕМЕНТОВ', loading: 'ЗАГРУЗКА...', empty: 'ПАПКА ПУСТА', error: 'ОШИБКА', found: 'НАЙДЕНО', noResults: 'НИЧЕГО НЕ НАЙДЕНО', noPreview: 'Предпросмотр недоступен', download: 'СКАЧАТЬ', moveHere: 'ПЕРЕМЕСТИТЬ СЮДА', board: 'МОИ МЫСЛИ', addNote: '+ ЗАМЕТКА', clearOld: 'УДАЛИТЬ СТАРШЕ 24Ч', export: 'ЭКСПОРТ', delete: 'Удалить', splash: ['ИНИЦИАЛИЗАЦИЯ СИСТЕМЫ...','ЗАГРУЗКА МОДУЛЕЙ...','ПОДКЛЮЧЕНИЕ К ДИСКАМ...','ИНИЦИАЛИЗАЦИЯ ИНДЕКСА...','СИСТЕМА ГОТОВА'] },
    en: { name: 'ODYSSEY', nav: 'NAVIGATION', files: 'Files', thoughts: 'My thoughts', disks: 'DRIVES', search: 'SEARCH', searchPlaceholder: 'Find files...', recent: 'RECENT', system: 'System', preview: 'PREVIEW', ready: 'READY', scanning: 'SCANNING', elements: 'ITEMS', loading: 'LOADING...', empty: 'FOLDER EMPTY', error: 'ERROR', found: 'FOUND', noResults: 'NOTHING FOUND', noPreview: 'Preview unavailable', download: 'DOWNLOAD', moveHere: 'MOVE HERE', board: 'MY THOUGHTS', addNote: '+ NOTE', clearOld: 'DELETE OLDER 24H', export: 'EXPORT', delete: 'Delete', splash: ['SYSTEM INIT...','LOADING MODULES...','CONNECTING DRIVES...','INDEX INIT...','SYSTEM READY'] },
    de: { name: 'ODYSSEY', nav: 'NAVIGATION', files: 'Dateien', thoughts: 'Meine Gedanken', disks: 'LAUFWERKE', search: 'SUCHE', searchPlaceholder: 'Dateien finden...', recent: 'ZULETZT', system: 'System', preview: 'VORSCHAU', ready: 'BEREIT', scanning: 'SCANNEN', elements: 'ELEMENTE', loading: 'LADEN...', empty: 'ORDNER LEER', error: 'FEHLER', found: 'GEFUNDEN', noResults: 'NICHTS GEFUNDEN', noPreview: 'Vorschau nicht verfügbar', download: 'HERUNTERLADEN', moveHere: 'HIERHER VERSCHIEBEN', board: 'MEINE GEDANKEN', addNote: '+ NOTIZ', clearOld: 'ÄLTER ALS 24H LÖSCHEN', export: 'EXPORTIEREN', delete: 'Löschen', splash: ['SYSTEMINIT...','MODULE LADEN...','LAUFWERKE VERBINDEN...','INDEX INIT...','SYSTEM BEREIT'] },
    fr: { name: 'ODYSSEY', nav: 'NAVIGATION', files: 'Fichiers', thoughts: 'Mes pensées', disks: 'LECTEURS', search: 'RECHERCHE', searchPlaceholder: 'Trouver des fichiers...', recent: 'RÉCENT', system: 'Système', preview: 'APERÇU', ready: 'PRÊT', scanning: 'ANALYSE', elements: 'ÉLÉMENTS', loading: 'CHARGEMENT...', empty: 'DOSSIER VIDE', error: 'ERREUR', found: 'TROUVÉ', noResults: 'RIEN TROUVÉ', noPreview: 'Aperçu indisponible', download: 'TÉLÉCHARGER', moveHere: 'DÉPLACER ICI', board: 'MES PENSÉES', addNote: '+ NOTE', clearOld: 'SUPPRIMER > 24H', export: 'EXPORTER', delete: 'Supprimer', splash: ['INIT SYSTÈME...','CHARGEMENT MODULES...','CONNEXION LECTEURS...','INIT INDEX...','SYSTÈME PRÊT'] },
    uk: { name: 'ОДІССЕЙ', nav: 'НАВІГАЦІЯ', files: 'Файли', thoughts: 'Мої думки', disks: 'ДИСКИ', search: 'ПОШУК', searchPlaceholder: 'Знайти файли...', recent: 'НЕЩОДАВНІ', system: 'Системні', preview: 'ПЕРЕГЛЯД', ready: 'ГОТОВО', scanning: 'СКАНУВАННЯ', elements: 'ЕЛЕМЕНТІВ', loading: 'ЗАВАНТАЖЕННЯ...', empty: 'ПОРОЖНЯ ПАПКА', error: 'ПОМИЛКА', found: 'ЗНАЙДЕНО', noResults: 'НІЧОГО НЕ ЗНАЙДЕНО', noPreview: 'Перегляд недоступний', download: 'ЗАВАНТАЖИТИ', moveHere: 'ПЕРЕМІСТИТИ СЮДИ', board: 'МОЇ ДУМКИ', addNote: '+ НОТАТКА', clearOld: 'ВИДАЛИТИ СТАРІШІ ЗА 24Г', export: 'ЕКСПОРТ', delete: 'Видалити', splash: ['ІНІЦІАЛІЗАЦІЯ СИСТЕМИ...','ЗАВАНТАЖЕННЯ МОДУЛІВ...','ПІДКЛЮЧЕННЯ ДО ДИСКІВ...','ІНІЦІАЛІЗАЦІЯ ІНДЕКСУ...','СИСТЕМА ГОТОВА'] },
    zh: { name: '奥德赛', nav: '导航', files: '文件', thoughts: '我的想法', disks: '磁盘', search: '搜索', searchPlaceholder: '查找文件...', recent: '最近', system: '系统', preview: '预览', ready: '就绪', scanning: '扫描中', elements: '项', loading: '加载中...', empty: '文件夹为空', error: '错误', found: '已找到', noResults: '未找到结果', noPreview: '预览不可用', download: '下载', moveHere: '移动到此处', board: '我的想法', addNote: '+ 笔记', clearOld: '删除24小时前', export: '导出', delete: '删除', splash: ['系统初始化...','加载模块...','连接磁盘...','初始化索引...','系统就绪'] }
};

const LANG_CYCLE = ['ru','en','de','fr','uk','zh'];
let langIndex = 0;

function t(key) { return LANGS[currentLang][key] || LANGS.ru[key] || key; }

function setLang(lang) {
    currentLang = lang;
    langIndex = LANG_CYCLE.indexOf(lang);
    localStorage.setItem('odyssey_lang', lang);
    document.querySelectorAll('.lang-btn').forEach(btn => btn.classList.toggle('active', btn.dataset.lang === lang));
    applyTranslations();
}

function applyTranslations() {
    const navFiles = document.getElementById('navFiles');
    const navBoard = document.getElementById('navBoard');
    if (navFiles) navFiles.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M22 19a2 2 0 01-2 2H4a2 2 0 01-2-2V5a2 2 0 012-2h5l2 3h9a2 2 0 012 2z"/></svg>${t('files')}`;
    if (navBoard) navBoard.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18M3 9h18"/></svg>${t('thoughts')}`;
    const si = document.getElementById('searchInput');
    if (si) si.placeholder = t('searchPlaceholder');
    const labels = document.querySelectorAll('.sidebar-label');
    if (labels[0]) labels[0].textContent = t('nav');
    if (labels[1]) labels[1].textContent = t('disks');
    if (labels[2]) labels[2].textContent = t('search');
    const sl = document.querySelector('.sidebar-title');
    if (sl) sl.textContent = t('name');
    const pl = document.querySelector('.preview-label');
    if (pl) pl.textContent = t('preview');
    setStatus(t('ready'));
}

function cycleLang() {
    langIndex = (langIndex + 1) % LANG_CYCLE.length;
    setLang(LANG_CYCLE[langIndex]);
}

const fileGrid = document.getElementById('fileGrid');
const breadcrumb = document.getElementById('breadcrumb');
const searchInput = document.getElementById('searchInput');
const searchDropdown = document.getElementById('searchDropdown');
const previewPanel = document.getElementById('previewPanel');
const previewName = document.getElementById('previewName');
const previewBody = document.getElementById('previewBody');
const splash = document.getElementById('splash');
const splashBar = document.getElementById('splashBar');
const appEl = document.getElementById('app');
const scannerStatus = document.getElementById('scannerStatus');
const statusText = document.getElementById('statusText');

const FILE_ICONS = {
    folder: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M22 19a2 2 0 01-2 2H4a2 2 0 01-2-2V5a2 2 0 012-2h5l2 3h9a2 2 0 012 2z"/></svg>`,
    image: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/></svg>`,
    audio: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>`,
    document: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14,2 14,8 20,8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>`,
    code: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><polyline points="16,18 22,12 16,6"/><polyline points="8,6 2,12 8,18"/></svg>`,
    archive: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><polyline points="21,8 21,21 3,21 3,8"/><rect x="1" y="3" width="22" height="5"/><line x1="10" y1="12" x2="14" y2="12"/></svg>`,
    file: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M13 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V9z"/><polyline points="13,2 13,9 20,9"/></svg>`
};

const EXT_MAP = {
    '.jpg':'image','.jpeg':'image','.png':'image','.gif':'image','.bmp':'image','.webp':'image',
    '.mp3':'audio','.wav':'audio','.flac':'audio','.ogg':'audio','.aac':'audio','.m4a':'audio',
    '.pdf':'document','.doc':'document','.docx':'document','.xls':'document','.xlsx':'document',
    '.txt':'document','.md':'document','.rtf':'document',
    '.js':'code','.ts':'code','.py':'code','.html':'code','.css':'code',
    '.zip':'archive','.rar':'archive','.7z':'archive','.tar':'archive','.gz':'archive'
};

function getFileType(ext) { return EXT_MAP[ext] || 'file'; }

function formatSize(bytes) {
    if (!bytes || bytes === 0) return '';
    const units = ['Б', 'КБ', 'МБ', 'ГБ'];
    let i = 0;
    while (bytes >= 1024 && i < units.length - 1) { bytes /= 1024; i++; }
    return `${bytes.toFixed(i > 0 ? 1 : 0)} ${units[i]}`;
}

function setStatus(text, scanning = false) {
    statusText.textContent = text;
    const dot = scannerStatus.querySelector('.status-dot');
    if (scanning) dot.classList.add('scanning');
    else dot.classList.remove('scanning');
}

function navigateTo(path) {
    currentPath = path;
    searchInput.value = '';
    searchDropdown.classList.add('hidden');
    loadFiles(path);
    updateBreadcrumb(path);
}

function updateBreadcrumb(path) {
    if (path === '.') {
        breadcrumb.innerHTML = '<button class="crumb" onclick="navigateTo(\'.\')">ДИСКИ</button>';
        return;
    }
    const parts = path.replace(/\\/g, '/').split('/').filter(Boolean);
    let html = '<button class="crumb" onclick="navigateTo(\'.\')">ДИСКИ</button>';
    let accumulated = '';
    parts.forEach(part => {
        accumulated += (accumulated ? '/' : '') + part;
        html += `<span class="crumb-sep">›</span>`;
        html += `<button class="crumb" onclick="navigateTo('${accumulated.replace(/'/g, "\\'")}')">${part}</button>`;
    });
    breadcrumb.innerHTML = html;
}

async function loadFiles(path) {
    fileGrid.innerHTML = '<div class="loading">ЗАГРУЗКА...</div>';
    setStatus('СКАНИРОВАНИЕ', true);
    try {
        const res = await fetch(`/api/files?path=${encodeURIComponent(path)}&show_system=${showSystem}`);
        const data = await res.json();
        renderFiles(data.files);
        setStatus(`${data.files.length} ЭЛЕМЕНТОВ`);
    } catch (e) {
        fileGrid.innerHTML = '<div class="loading">ОШИБКА ЗАГРУЗКИ</div>';
        setStatus('ОШИБКА');
    }
}

function toggleSystem(checked) {
    showSystem = checked;
    loadFiles(currentPath);
}

function renderFiles(files) {
    if (!files || files.length === 0) {
        fileGrid.innerHTML = '<div class="loading">ПАПКА ПУСТА</div>';
        return;
    }
    fileGrid.innerHTML = files.map((f, i) => {
        const type = f.is_dir ? 'folder' : getFileType(f.ext);
        const icon = FILE_ICONS[type];
        const thumb = f.thumbnail ? `<img src="/api/thumbnail/${f.thumbnail}" alt="">` : icon;
        const meta = f.is_dir ? '' : formatSize(f.size);
        const blurClass = f.is_locked ? ' preview-blur' : '';
        const draggable = !f.is_dir ? 'draggable="true"' : '';
        const dataAttr = !f.is_dir ? `data-path="${f.path.replace(/\\/g, '\\\\').replace(/"/g, '&quot;')}"` : '';
        const dropAttr = f.is_dir ? `data-folder="${f.path.replace(/\\/g, '\\\\').replace(/"/g, '&quot;')}"` : '';
        return `
            <div class="file-card scan-appear${blurClass}" style="animation-delay: ${i * 30}ms"
                 onclick="${f.is_dir
                     ? `navigateTo('${f.path.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}')`
                     : `previewFile('${f.path.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}', '${f.name.replace(/'/g, "\\'")}')`
                 }"
                 ${!f.is_dir ? `ondblclick="event.stopPropagation();openFile('${f.path.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}')"` : ''}
                 ${draggable} ${dataAttr} ${dropAttr}>
                <div class="file-thumb">${thumb}</div>
                <div class="file-name" title="${f.name}">${f.name}</div>
                ${meta ? `<div class="file-meta">${meta}</div>` : ''}
            </div>`;
    }).join('');
    setupDragAndDrop();
}

async function previewFile(path, name) {
    previewName.textContent = name;
    previewPanel.classList.remove('hidden');
    appEl.classList.remove('no-preview');
    const ext = path.split('.').pop().toLowerCase();
    const encoded = encodeURIComponent(path);
    const openBtn = `<div style="margin-top:16px;text-align:center;"><button onclick="openFile('${path.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}')" style="padding:10px 24px;background:var(--green);color:#000;border:none;border-radius:8px;font-size:12px;letter-spacing:1px;cursor:pointer;font-weight:600;">ОТКРЫТЬ В СИСТЕМЕ</button></div>`;

    if (['jpg','jpeg','png','gif','bmp','webp'].includes(ext)) {
        previewBody.innerHTML = `<img src="/api/preview?path=${encoded}" alt="${name}">` + openBtn;
    } else if (['mp3','wav','flac','ogg','aac','m4a'].includes(ext)) {
        previewBody.innerHTML = `
            <div class="preview-placeholder">
                <svg viewBox="0 0 24 24" fill="none" stroke="var(--accent)" stroke-width="1.5">
                    <path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>
                </svg>
                <p style="color:var(--text);margin-bottom:12px;font-size:13px;">${name}</p>
                <audio controls autoplay style="width:100%;">
                    <source src="/api/file?path=${encoded}" type="audio/${ext === 'ogg' ? 'ogg' : ext === 'wav' ? 'wav' : 'mpeg'}">
                </audio>
            </div>` + openBtn;
    } else if (['txt','md','json','py','js','ts','html','css','xml','csv','log','ini','cfg'].includes(ext)) {
        try {
            const res = await fetch(`/api/preview?path=${encoded}`);
            const data = await res.json();
            previewBody.innerHTML = `<pre>${escapeHtml(data.content)}</pre>` + openBtn;
        } catch { previewBody.innerHTML = '<p style="color:var(--text-dim)">Не удалось загрузить предпросмотр</p>' + openBtn; }
    } else if (['pdf'].includes(ext)) {
        previewBody.innerHTML = `<iframe src="/api/file?path=${encoded}"></iframe>` + openBtn;
    } else {
        previewBody.innerHTML = `
            <div class="preview-placeholder">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                    <path d="M13 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V9z"/>
                    <polyline points="13,2 13,9 20,9"/>
                </svg>
                <p>Предпросмотр недоступен</p>
            </div>` + openBtn;
    }
}

async function openFile(path) {
    try {
        await fetch('/api/open', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({ path })
        });
    } catch (err) { console.error('Open failed:', err); }
}

function closePreview() {
    previewPanel.classList.add('hidden');
    appEl.classList.add('no-preview');
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function showView(view) {
    currentView = view;
    document.getElementById('navFiles').classList.toggle('active', view === 'files');
    document.getElementById('navBoard').classList.toggle('active', view === 'board');
    document.getElementById('filesView').classList.toggle('hidden', view !== 'files');
    document.getElementById('boardView').classList.toggle('hidden', view !== 'board');
    document.querySelector('.breadcrumb').classList.toggle('hidden', view !== 'files');
    if (view === 'board') cleanupAndLoadNotes();
    else if (view === 'files' && currentPath === '.') loadRecent();
}

// ========== RECENT ==========
async function loadRecent() {
    const section = document.getElementById('recentSection');
    const grid = document.getElementById('recentGrid');
    try {
        const res = await fetch('/api/recent');
        const data = await res.json();
        if (!data.files || data.files.length === 0) { section.classList.add('hidden'); return; }
        section.classList.remove('hidden');
        grid.innerHTML = data.files.map(f => {
            const type = getFileType(f.ext);
            const icon = FILE_ICONS[type];
            const thumb = f.thumbnail
                ? `<img src="/api/thumbnail/${f.thumbnail}" alt="">`
                : `<div style="padding:16px">${icon}</div>`;
            return `
                <div class="recent-card" onclick="previewFile('${f.path.replace(/'/g, "\\'")}', '${f.name.replace(/'/g, "\\'")}')">
                    <div class="recent-card-thumb">${thumb}</div>
                    <div class="recent-card-name" title="${f.name}">${f.name}</div>
                </div>`;
        }).join('');
    } catch { section.classList.add('hidden'); }
}

// ========== BOARD / NOTES ==========
async function cleanupAndLoadNotes() {
    await fetch('/api/notes/cleanup', { method: 'POST' });
    loadNotes();
}

async function loadNotes() {
    const res = await fetch('/api/notes');
    const data = await res.json();
    const board = document.getElementById('board');
    board.querySelectorAll('.note').forEach(n => n.remove());
    data.notes.forEach((note, i) => setTimeout(() => createNoteElement(note, true), i * 60));
}

function createNoteElement(note, animate = false) {
    const board = document.getElementById('board');
    const el = document.createElement('div');
    el.className = 'note';
    if (animate) el.classList.add('appear');
    el.id = `note-${note.id}`;
    el.style.left = note.x + 'px';
    el.style.top = note.y + 'px';
    el.style.backgroundColor = note.color;
    const rotations = [-1, 0.5, -1.5, 1, -0.8];
    el.style.transform = `rotate(${rotations[note.id % rotations.length]}deg)`;

    const dateStr = note.created_at
        ? new Date(note.created_at).toLocaleDateString('ru-RU', {day:'numeric', month:'short', hour:'2-digit', minute:'2-digit'})
        : '';
    const created = new Date(note.created_at).getTime();
    const hoursLeft = Math.max(0, 24 - (Date.now() - created) / 3600000);
    const ttlStr = hoursLeft < 1 ? `${Math.round(hoursLeft * 60)}мин` : `${hoursLeft.toFixed(1)}ч`;

    el.innerHTML = `
        <div class="note-header">
            <span class="note-date">${dateStr} · ${ttlStr}</span>
            <button class="note-btn" onclick="deleteNote(${note.id})" title="Удалить">✕</button>
        </div>
        <textarea onchange="saveNote(${note.id}, this)">${note.content || ''}</textarea>`;

    el.addEventListener('mousedown', e => {
        if (e.target.tagName === 'TEXTAREA' || e.target.tagName === 'BUTTON') return;
        dragState = { el, offsetX: e.clientX - el.offsetLeft, offsetY: e.clientY - el.offsetTop };
    });
    board.appendChild(el);
}

document.addEventListener('mousemove', e => {
    if (!dragState) return;
    dragState.el.style.left = (e.clientX - dragState.offsetX) + 'px';
    dragState.el.style.top = (e.clientY - dragState.offsetY) + 'px';
});

document.addEventListener('mouseup', () => {
    if (dragState) {
        const id = dragState.el.id.replace('note-', '');
        fetch(`/api/notes/${id}`, {
            method: 'PUT', headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({ x: parseInt(dragState.el.style.left), y: parseInt(dragState.el.style.top) })
        });
        dragState = null;
    }
});

async function addNote() {
    const colors = ['#fffde7','#fce4ec','#e8f5e9','#e3f2fd','#fff3e0','#f3e5f5','#e0f7fa','#fff8e1'];
    const res = await fetch('/api/notes', {
        method: 'POST', headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({ content: '', color: colors[Math.floor(Math.random() * colors.length)],
            x: 50 + Math.random() * 400, y: 80 + Math.random() * 300 })
    });
    createNoteElement(await res.json(), true);
}

async function clearOldNotes() {
    if (!confirm('Удалить все заметки старше 24 часов?')) return;
    const res = await fetch('/api/notes');
    const data = await res.json();
    for (const note of data.notes) {
        if (Date.now() - new Date(note.created_at).getTime() > 24*3600000) {
            const el = document.getElementById(`note-${note.id}`);
            if (el) { el.classList.add('vanish'); await new Promise(r => setTimeout(r, 300)); }
            await fetch(`/api/notes/${note.id}`, { method: 'DELETE' });
            el?.remove();
        }
    }
}

function exportNotes() {
    fetch('/api/notes').then(r => r.json()).then(data => {
        const text = data.notes.map(n => `[${new Date(n.created_at).toLocaleString('ru-RU')}]\n${n.content}\n`).join('\n---\n\n');
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' }));
        a.download = `odyssey-notes-${new Date().toISOString().slice(0,10)}.txt`;
        a.click();
    });
}

async function saveNote(id, textarea) {
    await fetch(`/api/notes/${id}`, { method: 'PUT', headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({ content: textarea.value }) });
}

async function deleteNote(id) {
    const el = document.getElementById(`note-${id}`);
    if (el) { el.classList.add('vanish'); await new Promise(r => setTimeout(r, 300)); }
    await fetch(`/api/notes/${id}`, { method: 'DELETE' });
    el?.remove();
}

// ========== SEARCH ==========
let searchDebounce;
searchInput.addEventListener('input', e => {
    clearTimeout(searchDebounce);
    const q = e.target.value.trim();
    if (!q) { searchDropdown.classList.add('hidden'); if (currentView === 'files') loadFiles(currentPath); return; }
    searchDebounce = setTimeout(() => instantSearch(q), 150);
});
searchInput.addEventListener('focus', () => { if (searchInput.value.trim()) searchDropdown.classList.remove('hidden'); });
document.addEventListener('click', e => { if (!e.target.closest('.search-box')) searchDropdown.classList.add('hidden'); });
searchInput.addEventListener('keydown', e => {
    if (e.key === 'Escape') { searchDropdown.classList.add('hidden'); searchInput.blur(); }
    if (e.key === 'Enter') { const first = searchDropdown.querySelector('.search-item'); if (first) first.click(); }
});

async function instantSearch(q) {
    setStatus('ПОИСК...', true);
    try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`);
        const data = await res.json();
        if (!data.results || data.results.length === 0) {
            searchDropdown.innerHTML = '<div style="padding:16px;text-align:center;color:var(--text-dim);font-size:12px;letter-spacing:1px">НИЧЕГО НЕ НАЙДЕНО</div>';
            searchDropdown.classList.remove('hidden');
            setStatus('НЕТ РЕЗУЛЬТАТОВ');
            return;
        }
        setStatus(`НАЙДЕНО: ${data.results.length}`);
        searchDropdown.innerHTML = data.results.slice(0, 10).map(f => {
            const type = f.is_dir ? 'folder' : getFileType(f.ext);
            const icon = FILE_ICONS[type];
            return `
                <div class="search-item" onclick="${f.is_dir
                    ? `navigateTo('${f.path.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}')`
                    : `previewFile('${f.path.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}', '${f.name.replace(/'/g, "\\'")}')`
                }">
                    <div class="search-item-icon">${icon}</div>
                    <div class="search-item-info">
                        <div class="search-item-name">${f.name}</div>
                        <div class="search-item-path">${f.parent_path || ''}</div>
                    </div>
                </div>`;
        }).join('');
        searchDropdown.classList.remove('hidden');
    } catch { setStatus('ОШИБКА'); }
}

// ========== DRIVES ==========
async function loadDrives() {
    const res = await fetch('/api/drives');
    const data = await res.json();
    document.getElementById('driveList').innerHTML = data.drives.map(d => `
        <div class="drive-item" onclick="navigateTo('${d.path.replace(/\\/g, '\\\\')}')">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                <rect x="2" y="6" width="20" height="12" rx="2"/>
                <path d="M6 6V4a2 2 0 012-2h8a2 2 0 012 2v2"/>
            </svg>
            ${d.name}
        </div>`).join('');
}

// ========== DRAG & DROP ==========
function setupDragAndDrop() {
    fileGrid.querySelectorAll('.file-card').forEach(card => {
        const filePath = card.getAttribute('data-path');
        const folderPath = card.getAttribute('data-folder');

        if (filePath) {
            card.addEventListener('dragstart', e => {
                dragFileInfo = filePath;
                card.classList.add('dragging');
                e.dataTransfer.effectAllowed = 'move';
                e.dataTransfer.setData('text/plain', filePath);
            });
            card.addEventListener('dragend', () => {
                card.classList.remove('dragging');
                dragFileInfo = null;
                fileGrid.querySelectorAll('.drag-over').forEach(el => el.classList.remove('drag-over'));
            });
        }
        if (folderPath) {
            card.addEventListener('dragover', e => {
                if (!dragFileInfo) return;
                e.preventDefault();
                e.dataTransfer.dropEffect = 'move';
                card.classList.add('drag-over');
            });
            card.addEventListener('dragleave', () => card.classList.remove('drag-over'));
            card.addEventListener('drop', async e => {
                e.preventDefault();
                card.classList.remove('drag-over');
                if (!dragFileInfo || dragFileInfo === folderPath || folderPath.startsWith(dragFileInfo)) return;
                card.classList.add('drop-anim');
                try {
                    const res = await fetch('/api/move', {
                        method: 'POST', headers: {'Content-Type': 'application/json'},
                        body: JSON.stringify({ source: dragFileInfo, dest: folderPath })
                    });
                    const data = await res.json();
                    if (data.ok) loadFiles(currentPath);
                } catch (err) { console.error('Move failed:', err); }
                setTimeout(() => card.classList.remove('drop-anim'), 400);
            });
        }
    });
}

// ========== SPLASH ==========
async function bootApp() {
    const savedLang = localStorage.getItem('odyssey_lang');
    if (savedLang && LANGS[savedLang]) { currentLang = savedLang; langIndex = LANG_CYCLE.indexOf(savedLang); }

    // Cycle title through languages
    const titleEl = document.querySelector('.splash-title');
    let cycleCount = 0;
    const langCycle = setInterval(() => {
        if (cycleCount >= LANG_CYCLE.length * 2) { clearInterval(langCycle); return; }
        const idx = cycleCount % LANG_CYCLE.length;
        const lang = LANG_CYCLE[idx];
        titleEl.textContent = LANGS[lang].name;
        titleEl.style.color = idx % 2 === 0 ? 'var(--accent)' : 'var(--accent-2)';
        titleEl.style.textShadow = `0 0 30px ${idx % 2 === 0 ? 'rgba(0,229,255,0.4)' : 'rgba(233,30,140,0.4)'}`;
        cycleCount++;
    }, 400);

    const splashPhrases = LANGS[currentLang].splash;
    for (let i = 0; i < splashPhrases.length; i++) {
        splashBar.style.width = Math.round(((i + 1) / splashPhrases.length) * 100) + '%';
        document.getElementById('splashText').textContent = splashPhrases[i];
        await new Promise(r => setTimeout(r, 700));
    }

    clearInterval(langCycle);
    titleEl.textContent = t('name');
    titleEl.style.color = 'var(--accent)';
    titleEl.style.textShadow = '0 0 30px rgba(0,229,255,0.4)';

    await loadDrives();
    loadRecent();
    applyTranslations();
    splash.classList.add('fade-out');
    appEl.classList.remove('hidden');
    appEl.classList.add('no-preview');
    setTimeout(() => splash.remove(), 600);
}

// ========== KEYBOARD ==========
document.addEventListener('keydown', e => {
    if (e.key === '/' && document.activeElement !== searchInput) { e.preventDefault(); searchInput.focus(); }
    if (e.key === 'Escape') closePreview();
});

// ========== INIT ==========
bootApp();
