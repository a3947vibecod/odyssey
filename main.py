import os
import sqlite3
import hashlib
import json
import subprocess
from pathlib import Path
from datetime import datetime
from typing import Optional

from fastapi import FastAPI, Request, Query, HTTPException
from fastapi.responses import HTMLResponse, FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates
from PIL import Image
import shutil

app = FastAPI(title="Одиссей")
app.mount("/static", StaticFiles(directory="static"), name="static")

templates = Jinja2Templates(directory="templates")

DB_PATH = "data/odyssey_v2.db"
THUMBNAILS_DIR = "data/thumbnails"
DOODLES_DIR = "static/doodles"

os.makedirs(THUMBNAILS_DIR, exist_ok=True)


def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    conn = get_db()
    conn.executescript("""
        CREATE TABLE IF NOT EXISTS files (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            path TEXT UNIQUE NOT NULL,
            name TEXT NOT NULL,
            ext TEXT,
            size INTEGER,
            modified TEXT,
            is_dir INTEGER DEFAULT 0,
            parent_path TEXT,
            thumbnail TEXT,
            tags TEXT DEFAULT '[]',
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        );
        CREATE INDEX IF NOT EXISTS idx_files_name ON files(name);
        CREATE INDEX IF NOT EXISTS idx_files_ext ON files(ext);
        CREATE INDEX IF NOT EXISTS idx_files_parent ON files(parent_path);

        CREATE TABLE IF NOT EXISTS notes (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            content TEXT NOT NULL,
            color TEXT DEFAULT '#fff9c4',
            x REAL DEFAULT 100,
            y REAL DEFAULT 100,
            pinned INTEGER DEFAULT 0,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP,
            updated_at TEXT DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS settings (
            key TEXT PRIMARY KEY,
            value TEXT
        );
    """)
    conn.commit()
    conn.close()


def cleanup_old_notes():
    try:
        conn = get_db()
        conn.execute("DELETE FROM notes WHERE created_at < datetime('now', '-1 day')")
        conn.commit()
        conn.close()
    except Exception:
        pass


def generate_thumbnail(file_path: str, file_ext: str) -> Optional[str]:
    thumb_name = hashlib.md5(file_path.encode()).hexdigest() + ".jpg"
    thumb_path = os.path.join(THUMBNAILS_DIR, thumb_name)

    if os.path.exists(thumb_path):
        return thumb_name

    try:
        if file_ext.lower() in ['.jpg', '.jpeg', '.png', '.gif', '.bmp', '.webp']:
            with Image.open(file_path) as img:
                img.thumbnail((200, 200))
                if img.mode in ('RGBA', 'P'):
                    img = img.convert('RGB')
                img.save(thumb_path, "JPEG", quality=85)
                return thumb_name
    except Exception:
        pass
    return None


def scan_directory(path: str, conn: sqlite3.Connection, depth: int = 0, max_depth: int = 1):
    try:
        entries = os.scandir(path)
        for entry in entries:
            try:
                full_path = entry.path
                name = entry.name
                is_dir = entry.is_dir()
                stat = entry.stat()
                ext = os.path.splitext(name)[1].lower() if not is_dir else ''
                modified = datetime.fromtimestamp(stat.st_mtime).isoformat()

                thumbnail = None
                if not is_dir and ext in ['.jpg', '.jpeg', '.png', '.gif', '.bmp', '.webp']:
                    thumbnail = generate_thumbnail(full_path, ext)

                conn.execute("""
                    INSERT OR REPLACE INTO files (path, name, ext, size, modified, is_dir, parent_path, thumbnail)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """, (full_path, name, ext, stat.st_size, modified, int(is_dir), path, thumbnail))

                if is_dir and not name.startswith('.') and depth < max_depth:
                    scan_directory(full_path, conn, depth + 1, max_depth)
            except (PermissionError, OSError):
                continue
    except (PermissionError, OSError):
        pass


@app.on_event("startup")
async def startup():
    init_db()


@app.get("/", response_class=HTMLResponse)
async def index(request: Request):
    doodle_files = []
    if os.path.exists(DOODLES_DIR):
        doodle_files = [f for f in os.listdir(DOODLES_DIR) if f.endswith(('.svg', '.png', '.jpg'))]

    doodle = None
    if doodle_files:
        day_index = datetime.now().day % len(doodle_files)
        doodle = f"/static/doodles/{doodle_files[day_index]}"

    return templates.TemplateResponse(
        request=request,
        name="index.html",
        context={"doodle": doodle}
    )


@app.get("/api/scan")
async def scan_path(path: str = Query(..., description="Path to scan")):
    if not os.path.exists(path):
        raise HTTPException(status_code=404, detail="Path not found")

    conn = get_db()
    conn.execute("DELETE FROM files WHERE parent_path LIKE ?", (f"{path}%",))
    scan_directory(path, conn)
    conn.commit()

    files = conn.execute(
        "SELECT * FROM files WHERE parent_path = ? ORDER BY is_dir DESC, name",
        (path,)
    ).fetchall()
    conn.close()

    return {
        "path": path,
        "files": [dict(f) for f in files]
    }


SYS_PATTERNS = ('$RECYCLE.BIN', '$WINDOWS.~BT', '$WinREAgent', '$SysReset',
                '$AV_ROOT', 'System Volume Information', 'pagefile.sys',
                'hiberfil.sys', 'swapfile.sys', 'ntuser', 'desktop.ini',
                'thumbs.db', '.git', '__pycache__')

def is_system(name: str) -> bool:
    low = name.lower()
    if low.startswith('.') or low.startswith('$'):
        return True
    return any(low.startswith(p.lower()) for p in SYS_PATTERNS)


@app.get("/api/files")
async def list_files(path: str = Query("."), show_system: bool = Query(False)):
    conn = get_db()

    if path == ".":
        drives = []
        for letter in "CDEFGH":
            drive = f"{letter}:\\"
            if os.path.exists(drive):
                drives.append({
                    "name": f"Диск {letter}:",
                    "path": drive,
                    "is_dir": 1,
                    "ext": "",
                    "size": 0,
                    "thumbnail": None
                })
        conn.close()
        return {"path": path, "files": drives}

    if not os.path.exists(path):
        conn.close()
        raise HTTPException(status_code=404, detail="Path not found")

    files_db = conn.execute(
        "SELECT * FROM files WHERE parent_path = ? ORDER BY is_dir DESC, name",
        (path,)
    ).fetchall()

    if not files_db:
        conn.execute("DELETE FROM files WHERE parent_path LIKE ?", (f"{path}%",))
        scan_directory(path, conn)
        conn.commit()
        files_db = conn.execute(
            "SELECT * FROM files WHERE parent_path = ? ORDER BY is_dir DESC, name",
            (path,)
        ).fetchall()

    files = [dict(f) for f in files_db]
    if not show_system:
        files = [f for f in files if not is_system(f['name'])]

    conn.close()
    return {"path": path, "files": files}


@app.get("/api/thumbnail/{filename}")
async def get_thumbnail(filename: str):
    thumb_path = os.path.join(THUMBNAILS_DIR, filename)
    if os.path.exists(thumb_path):
        return FileResponse(thumb_path, media_type="image/jpeg")
    raise HTTPException(status_code=404)


@app.get("/api/file")
async def get_file(path: str):
    if not os.path.exists(path):
        raise HTTPException(status_code=404)
    return FileResponse(path)


@app.get("/api/preview")
async def get_preview(path: str):
    if not os.path.exists(path):
        raise HTTPException(status_code=404, detail=f"File not found: {path}")

    ext = os.path.splitext(path)[1].lower()
    if ext in ['.jpg', '.jpeg', '.png', '.gif', '.bmp', '.webp']:
        return FileResponse(path)

    if ext == '.txt':
        try:
            with open(path, 'r', encoding='utf-8', errors='ignore') as f:
                content = f.read(5000)
            return JSONResponse({"type": "text", "content": content})
        except:
            pass

    return JSONResponse({"type": "unknown", "content": "Предпросмотр недоступен"})


@app.get("/api/notes")
async def get_notes():
    conn = get_db()
    notes = conn.execute("SELECT * FROM notes ORDER BY pinned DESC, created_at DESC").fetchall()
    conn.close()
    return {"notes": [dict(n) for n in notes]}


@app.post("/api/notes")
async def create_note(request: Request):
    data = await request.json()
    conn = get_db()
    cursor = conn.execute(
        "INSERT INTO notes (content, color, x, y) VALUES (?, ?, ?, ?)",
        (data.get("content", ""), data.get("color", "#fff9c4"),
         data.get("x", 100), data.get("y", 100))
    )
    note_id = cursor.lastrowid
    conn.commit()
    note = conn.execute("SELECT * FROM notes WHERE id = ?", (note_id,)).fetchone()
    conn.close()
    return dict(note)


@app.put("/api/notes/{note_id}")
async def update_note(note_id: int, request: Request):
    data = await request.json()
    conn = get_db()
    conn.execute(
        "UPDATE notes SET content=?, color=?, x=?, y=?, pinned=?, updated_at=CURRENT_TIMESTAMP WHERE id=?",
        (data.get("content", ""), data.get("color", "#fff9c4"),
         data.get("x", 0), data.get("y", 0), data.get("pinned", 0), note_id)
    )
    conn.commit()
    note = conn.execute("SELECT * FROM notes WHERE id = ?", (note_id,)).fetchone()
    conn.close()
    return dict(note)


@app.delete("/api/notes/{note_id}")
async def delete_note(note_id: int):
    conn = get_db()
    conn.execute("DELETE FROM notes WHERE id = ?", (note_id,))
    conn.commit()
    conn.close()
    return {"ok": True}


@app.post("/api/notes/cleanup")
async def cleanup_notes_endpoint():
    cleanup_old_notes()
    return {"ok": True}


@app.get("/api/recent")
async def get_recent():
    conn = get_db()
    files = conn.execute(
        "SELECT * FROM files WHERE is_dir = 0 AND ext IN ('.jpg','.jpeg','.png','.gif','.bmp','.webp','.mp4','.mkv','.avi','.mp3','.pdf','.txt') ORDER BY modified DESC LIMIT 20"
    ).fetchall()
    conn.close()
    return {"files": [dict(f) for f in files]}


@app.get("/api/search")
async def search_files(q: str = Query(...)):
    conn = get_db()
    results = conn.execute(
        "SELECT * FROM files WHERE name LIKE ? ORDER BY is_dir DESC, name LIMIT 100",
        (f"%{q}%",)
    ).fetchall()
    conn.close()
    return {"query": q, "results": [dict(r) for r in results]}


@app.post("/api/move")
async def move_file(request: Request):
    data = await request.json()
    source = data.get("source")
    dest_dir = data.get("dest")
    if not source or not dest_dir:
        raise HTTPException(status_code=400, detail="source and dest required")
    if not os.path.exists(source):
        raise HTTPException(status_code=404, detail="Source not found")
    if not os.path.exists(dest_dir) or not os.path.isdir(dest_dir):
        raise HTTPException(status_code=400, detail="Destination must be a directory")

    filename = os.path.basename(source)
    dest = os.path.join(dest_dir, filename)

    if os.path.exists(dest):
        base, ext = os.path.splitext(filename)
        counter = 1
        while os.path.exists(dest):
            dest = os.path.join(dest_dir, f"{base} ({counter}){ext}")
            counter += 1

    try:
        shutil.move(source, dest)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

    conn = get_db()
    old_parent = os.path.dirname(source)
    conn.execute("DELETE FROM files WHERE path = ?", (source,))
    conn.execute("DELETE FROM files WHERE parent_path LIKE ?", (f"{source}%",))
    conn.commit()

    scan_directory(dest_dir, conn, depth=0, max_depth=1)
    conn.commit()
    conn.close()

    return {"ok": True, "dest": dest}


@app.get("/api/drives")
async def get_drives():
    drives = []
    for letter in "CDEFGH":
        drive = f"{letter}:\\"
        if os.path.exists(drive):
            try:
                usage = os.statvfs(drive) if os.name != 'nt' else None
                drives.append({
                    "letter": letter,
                    "path": drive,
                    "name": f"Диск {letter}:"
                })
            except:
                drives.append({
                    "letter": letter,
                    "path": drive,
                    "name": f"Диск {letter}:"
                })
    return {"drives": drives}


@app.post("/api/open")
async def open_file(request: Request):
    data = await request.json()
    path = data.get("path")
    if not path or not os.path.exists(path):
        raise HTTPException(status_code=404, detail="File not found")
    try:
        os.startfile(path)
        return {"ok": True}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="127.0.0.1", port=8234)
