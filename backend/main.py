from pathlib import Path
from uuid import uuid4
import shutil

from fastapi import FastAPI, HTTPException, UploadFile, File, Form
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from .banco import BASE_DIR, conectar, iniciar_banco

FRONTEND = BASE_DIR / "frontend"
UPLOADS = FRONTEND / "uploads"
UPLOADS.mkdir(parents=True, exist_ok=True)
app = FastAPI(title="Menu Digital do Restaurante")
app.mount("/uploads", StaticFiles(directory=UPLOADS), name="uploads")
app.mount("/static", StaticFiles(directory=FRONTEND), name="static")

@app.on_event("startup")
def startup():
    iniciar_banco()

@app.get("/")
def menu():
    return FileResponse(FRONTEND / "index.html")

@app.get("/admin")
def admin():
    return FileResponse(FRONTEND / "admin.html")

@app.get("/api/empresa")
def obter_empresa():
    with conectar() as conn:
        row = conn.execute("SELECT nome, logotipo FROM empresa WHERE id=1").fetchone()
        return dict(row)

@app.put("/api/empresa")
async def guardar_empresa(nome: str = Form(...), logotipo: UploadFile | None = File(None)):
    nome = nome.strip()
    if not nome:
        raise HTTPException(400, "Informe o nome da empresa.")
    with conectar() as conn:
        atual = conn.execute("SELECT logotipo FROM empresa WHERE id=1").fetchone()
        caminho = atual["logotipo"] if atual else ""
        if logotipo and logotipo.filename:
            caminho = await guardar_imagem(logotipo)
        conn.execute("UPDATE empresa SET nome=?, logotipo=? WHERE id=1", (nome, caminho))
    return {"mensagem": "Dados da empresa guardados.", "nome": nome, "logotipo": caminho}

async def guardar_imagem(arquivo: UploadFile):
    extensao = Path(arquivo.filename or "").suffix.lower()
    permitidas = {".jpg", ".jpeg", ".png", ".webp", ".gif"}
    if extensao not in permitidas:
        raise HTTPException(400, "Formato de imagem não permitido. Use JPG, PNG, WEBP ou GIF.")
    nome = f"{uuid4().hex}{extensao}"
    destino = UPLOADS / nome
    with destino.open("wb") as f:
        shutil.copyfileobj(arquivo.file, f)
    return f"/uploads/{nome}"

@app.get("/api/produtos")
def listar_produtos():
    with conectar() as conn:
        rows = conn.execute("""
            SELECT id, nome, categoria, preco, imagem
            FROM produtos WHERE ativo=1 ORDER BY categoria, nome
        """).fetchall()
        return [dict(r) for r in rows]

@app.post("/api/produtos")
async def criar_produto(
    nome: str = Form(...),
    categoria: str = Form(...),
    preco: float = Form(...),
    imagem: UploadFile = File(...)
):
    nome, categoria = nome.strip(), categoria.strip()
    if not nome or not categoria or preco < 0:
        raise HTTPException(400, "Preencha corretamente todos os campos.")
    caminho = await guardar_imagem(imagem)
    with conectar() as conn:
        cur = conn.execute(
            "INSERT INTO produtos (nome,categoria,preco,imagem) VALUES (?,?,?,?)",
            (nome, categoria, preco, caminho)
        )
        return {"id": cur.lastrowid, "mensagem": "Produto criado."}

@app.put("/api/produtos/{produto_id}")
async def editar_produto(
    produto_id: int,
    nome: str = Form(...),
    categoria: str = Form(...),
    preco: float = Form(...),
    imagem: UploadFile | None = File(None)
):
    nome, categoria = nome.strip(), categoria.strip()
    if not nome or not categoria or preco < 0:
        raise HTTPException(400, "Preencha corretamente todos os campos.")
    with conectar() as conn:
        atual = conn.execute("SELECT * FROM produtos WHERE id=? AND ativo=1", (produto_id,)).fetchone()
        if not atual:
            raise HTTPException(404, "Produto não encontrado.")
        caminho = atual["imagem"]
        if imagem and imagem.filename:
            caminho = await guardar_imagem(imagem)
        conn.execute("""
            UPDATE produtos SET nome=?, categoria=?, preco=?, imagem=? WHERE id=?
        """, (nome, categoria, preco, caminho, produto_id))
    return {"mensagem": "Produto atualizado."}

@app.delete("/api/produtos/{produto_id}")
def eliminar_produto(produto_id: int):
    with conectar() as conn:
        cur = conn.execute("UPDATE produtos SET ativo=0 WHERE id=? AND ativo=1", (produto_id,))
        if cur.rowcount == 0:
            raise HTTPException(404, "Produto não encontrado.")
    return {"mensagem": "Produto eliminado."}
