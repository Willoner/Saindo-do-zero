from fastapi import FastAPI, APIRouter, HTTPException, Depends, UploadFile, File, Form
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import jwt
import bcrypt
import shutil

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Config
SECRET_KEY = os.environ.get('JWT_SECRET', 'garagem-facil-secret-key-2026')
ALGORITHM = 'HS256'
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24 * 7  # 7 days

# Uploads directory
UPLOADS_DIR = ROOT_DIR / 'uploads'
UPLOADS_DIR.mkdir(exist_ok=True)

app = FastAPI()
api_router = APIRouter(prefix="/api")
security = HTTPBearer()

# Models
class Usuario(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    nome: str
    email: EmailStr
    senha_hash: str
    criado_em: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class UsuarioCreate(BaseModel):
    nome: str
    email: EmailStr
    senha: str

class UsuarioLogin(BaseModel):
    email: EmailStr
    senha: str

class Cliente(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    nome: str
    telefone: str
    email: Optional[str] = None
    criado_em: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ClienteCreate(BaseModel):
    nome: str
    telefone: str
    email: Optional[str] = None

class Veiculo(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    cliente_id: str
    placa: str
    modelo: str
    marca: str
    ano: str
    cor: str
    foto_url: Optional[str] = None
    criado_em: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class VeiculoCreate(BaseModel):
    cliente_id: str
    placa: str
    modelo: str
    marca: str
    ano: str
    cor: str
    foto_url: Optional[str] = None

class Peca(BaseModel):
    nome: str
    quantidade: int
    valor_unitario: float

class OrdemServico(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    codigo: str
    cliente_id: str
    cliente_nome: str
    veiculo_id: str
    veiculo_info: str
    descricao: str
    status: str  # Aguardando, Em Andamento, Pausada, Concluídas
    pecas: List[Peca] = []
    valor_total: float = 0.0
    fotos_servico: List[str] = []
    pdf_url: Optional[str] = None
    criado_em: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    atualizado_em: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    concluido_em: Optional[datetime] = None

class OrdemServicoCreate(BaseModel):
    cliente_id: str
    veiculo_id: str
    descricao: str
    pecas: List[Peca] = []

class OrdemServicoUpdate(BaseModel):
    descricao: Optional[str] = None
    status: Optional[str] = None
    pecas: Optional[List[Peca]] = None
    fotos_servico: Optional[List[str]] = None
    pdf_url: Optional[str] = None

class ItemEstoque(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    nome: str
    codigo: str
    quantidade: int
    valor_unitario: float = 0.0
    criado_em: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ItemEstoqueCreate(BaseModel):
    nome: str
    codigo: str
    quantidade: int
    valor_unitario: float = 0.0

class EventoAgenda(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    titulo: str
    cliente_id: str
    veiculo_id: str
    descricao: str
    data_inicio: datetime
    data_fim: datetime
    os_id: Optional[str] = None
    criado_em: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class EventoAgendaCreate(BaseModel):
    titulo: str
    cliente_id: str
    veiculo_id: str
    descricao: str
    data_inicio: datetime
    data_fim: datetime

class Configuracoes(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = "config_principal"
    nome_oficina: str = "Garagem Fácil"
    telefone: str = ""
    endereco: str = ""
    email_notificacoes: bool = True
    push_notificacoes: bool = True
    estoque_minimo_alerta: int = 5

class ConfiguracoesUpdate(BaseModel):
    nome_oficina: Optional[str] = None
    telefone: Optional[str] = None
    endereco: Optional[str] = None
    email_notificacoes: Optional[bool] = None
    push_notificacoes: Optional[bool] = None
    estoque_minimo_alerta: Optional[int] = None

# Auth Helper Functions
def criar_token_acesso(data: dict):
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

def verificar_senha(senha: str, senha_hash: str) -> bool:
    return bcrypt.checkpw(senha.encode('utf-8'), senha_hash.encode('utf-8'))

def hash_senha(senha: str) -> str:
    salt = bcrypt.gensalt()
    return bcrypt.hashpw(senha.encode('utf-8'), salt).decode('utf-8')

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        payload = jwt.decode(credentials.credentials, SECRET_KEY, algorithms=[ALGORITHM])
        user_id: str = payload.get("sub")
        if user_id is None:
            raise HTTPException(status_code=401, detail="Token inválido")
        return user_id
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expirado")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Token inválido")

# Auth Endpoints
@api_router.post("/auth/register")
async def registrar(usuario: UsuarioCreate):
    existing = await db.usuarios.find_one({"email": usuario.email}, {"_id": 0})
    if existing:
        raise HTTPException(status_code=400, detail="Email já cadastrado")
    
    novo_usuario = Usuario(
        nome=usuario.nome,
        email=usuario.email,
        senha_hash=hash_senha(usuario.senha)
    )
    doc = novo_usuario.model_dump()
    doc['criado_em'] = doc['criado_em'].isoformat()
    await db.usuarios.insert_one(doc)
    
    token = criar_token_acesso({"sub": novo_usuario.id, "email": novo_usuario.email})
    return {"token": token, "usuario": {"id": novo_usuario.id, "nome": novo_usuario.nome, "email": novo_usuario.email}}

@api_router.post("/auth/login")
async def login(credentials: UsuarioLogin):
    usuario = await db.usuarios.find_one({"email": credentials.email}, {"_id": 0})
    if not usuario:
        raise HTTPException(status_code=401, detail="Credenciais inválidas")
    
    if not verificar_senha(credentials.senha, usuario['senha_hash']):
        raise HTTPException(status_code=401, detail="Credenciais inválidas")
    
    token = criar_token_acesso({"sub": usuario['id'], "email": usuario['email']})
    return {"token": token, "usuario": {"id": usuario['id'], "nome": usuario['nome'], "email": usuario['email']}}

@api_router.get("/auth/me")
async def get_me(user_id: str = Depends(get_current_user)):
    usuario = await db.usuarios.find_one({"id": user_id}, {"_id": 0, "senha_hash": 0})
    if not usuario:
        raise HTTPException(status_code=404, detail="Usuário não encontrado")
    return usuario

# Clientes Endpoints
@api_router.post("/clientes", response_model=Cliente)
async def criar_cliente(cliente: ClienteCreate, user_id: str = Depends(get_current_user)):
    novo_cliente = Cliente(**cliente.model_dump())
    doc = novo_cliente.model_dump()
    doc['criado_em'] = doc['criado_em'].isoformat()
    await db.clientes.insert_one(doc)
    return novo_cliente

@api_router.get("/clientes", response_model=List[Cliente])
async def listar_clientes(user_id: str = Depends(get_current_user)):
    clientes = await db.clientes.find({}, {"_id": 0}).to_list(1000)
    for cliente in clientes:
        if isinstance(cliente.get('criado_em'), str):
            cliente['criado_em'] = datetime.fromisoformat(cliente['criado_em'])
    return clientes

@api_router.get("/clientes/{cliente_id}", response_model=Cliente)
async def obter_cliente(cliente_id: str, user_id: str = Depends(get_current_user)):
    cliente = await db.clientes.find_one({"id": cliente_id}, {"_id": 0})
    if not cliente:
        raise HTTPException(status_code=404, detail="Cliente não encontrado")
    if isinstance(cliente.get('criado_em'), str):
        cliente['criado_em'] = datetime.fromisoformat(cliente['criado_em'])
    return cliente

@api_router.put("/clientes/{cliente_id}", response_model=Cliente)
async def atualizar_cliente(cliente_id: str, cliente_update: ClienteCreate, user_id: str = Depends(get_current_user)):
    result = await db.clientes.update_one(
        {"id": cliente_id},
        {"$set": cliente_update.model_dump()}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Cliente não encontrado")
    return await obter_cliente(cliente_id, user_id)

@api_router.delete("/clientes/{cliente_id}")
async def deletar_cliente(cliente_id: str, user_id: str = Depends(get_current_user)):
    await db.veiculos.delete_many({"cliente_id": cliente_id})
    result = await db.clientes.delete_one({"id": cliente_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Cliente não encontrado")
    return {"message": "Cliente deletado com sucesso"}

# Veículos Endpoints
@api_router.post("/veiculos", response_model=Veiculo)
async def criar_veiculo(veiculo: VeiculoCreate, user_id: str = Depends(get_current_user)):
    novo_veiculo = Veiculo(**veiculo.model_dump())
    doc = novo_veiculo.model_dump()
    doc['criado_em'] = doc['criado_em'].isoformat()
    await db.veiculos.insert_one(doc)
    return novo_veiculo

@api_router.get("/veiculos", response_model=List[Veiculo])
async def listar_veiculos(cliente_id: Optional[str] = None, user_id: str = Depends(get_current_user)):
    filtro = {"cliente_id": cliente_id} if cliente_id else {}
    veiculos = await db.veiculos.find(filtro, {"_id": 0}).to_list(1000)
    for veiculo in veiculos:
        if isinstance(veiculo.get('criado_em'), str):
            veiculo['criado_em'] = datetime.fromisoformat(veiculo['criado_em'])
    return veiculos

@api_router.get("/veiculos/{veiculo_id}", response_model=Veiculo)
async def obter_veiculo(veiculo_id: str, user_id: str = Depends(get_current_user)):
    veiculo = await db.veiculos.find_one({"id": veiculo_id}, {"_id": 0})
    if not veiculo:
        raise HTTPException(status_code=404, detail="Veículo não encontrado")
    if isinstance(veiculo.get('criado_em'), str):
        veiculo['criado_em'] = datetime.fromisoformat(veiculo['criado_em'])
    return veiculo

@api_router.delete("/veiculos/{veiculo_id}")
async def deletar_veiculo(veiculo_id: str, user_id: str = Depends(get_current_user)):
    result = await db.veiculos.delete_one({"id": veiculo_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Veículo não encontrado")
    return {"message": "Veículo deletado com sucesso"}

# Ordens de Serviço Endpoints
@api_router.post("/ordens-servico", response_model=OrdemServico)
async def criar_ordem_servico(ordem: OrdemServicoCreate, user_id: str = Depends(get_current_user)):
    cliente = await db.clientes.find_one({"id": ordem.cliente_id}, {"_id": 0})
    if not cliente:
        raise HTTPException(status_code=404, detail="Cliente não encontrado")
    
    veiculo = await db.veiculos.find_one({"id": ordem.veiculo_id}, {"_id": 0})
    if not veiculo:
        raise HTTPException(status_code=404, detail="Veículo não encontrado")
    
    total_os = await db.ordens_servico.count_documents({})
    codigo = f"OS-{total_os + 1:04d}"
    
    valor_total = sum(p.quantidade * p.valor_unitario for p in ordem.pecas)
    
    nova_os = OrdemServico(
        codigo=codigo,
        cliente_id=ordem.cliente_id,
        cliente_nome=cliente['nome'],
        veiculo_id=ordem.veiculo_id,
        veiculo_info=f"{veiculo['marca']} {veiculo['modelo']} - {veiculo['placa']}",
        descricao=ordem.descricao,
        status="Aguardando",
        pecas=[p.model_dump() for p in ordem.pecas],
        valor_total=valor_total
    )
    
    doc = nova_os.model_dump()
    doc['criado_em'] = doc['criado_em'].isoformat()
    doc['atualizado_em'] = doc['atualizado_em'].isoformat()
    await db.ordens_servico.insert_one(doc)
    
    # Baixa no estoque
    for peca in ordem.pecas:
        item_estoque = await db.estoque.find_one({"nome": peca.nome}, {"_id": 0})
        if item_estoque:
            nova_qtd = item_estoque['quantidade'] - peca.quantidade
            await db.estoque.update_one(
                {"id": item_estoque['id']},
                {"$set": {"quantidade": max(0, nova_qtd)}}
            )
    
    return nova_os

@api_router.get("/ordens-servico", response_model=List[OrdemServico])
async def listar_ordens_servico(status: Optional[str] = None, user_id: str = Depends(get_current_user)):
    filtro = {"status": status} if status else {}
    ordens = await db.ordens_servico.find(filtro, {"_id": 0}).sort("criado_em", -1).to_list(1000)
    for ordem in ordens:
        if isinstance(ordem.get('criado_em'), str):
            ordem['criado_em'] = datetime.fromisoformat(ordem['criado_em'])
        if isinstance(ordem.get('atualizado_em'), str):
            ordem['atualizado_em'] = datetime.fromisoformat(ordem['atualizado_em'])
        if ordem.get('concluido_em') and isinstance(ordem['concluido_em'], str):
            ordem['concluido_em'] = datetime.fromisoformat(ordem['concluido_em'])
    return ordens

@api_router.get("/ordens-servico/{os_id}", response_model=OrdemServico)
async def obter_ordem_servico(os_id: str, user_id: str = Depends(get_current_user)):
    ordem = await db.ordens_servico.find_one({"id": os_id}, {"_id": 0})
    if not ordem:
        raise HTTPException(status_code=404, detail="Ordem de serviço não encontrada")
    if isinstance(ordem.get('criado_em'), str):
        ordem['criado_em'] = datetime.fromisoformat(ordem['criado_em'])
    if isinstance(ordem.get('atualizado_em'), str):
        ordem['atualizado_em'] = datetime.fromisoformat(ordem['atualizado_em'])
    if ordem.get('concluido_em') and isinstance(ordem['concluido_em'], str):
        ordem['concluido_em'] = datetime.fromisoformat(ordem['concluido_em'])
    return ordem

@api_router.put("/ordens-servico/{os_id}", response_model=OrdemServico)
async def atualizar_ordem_servico(os_id: str, update: OrdemServicoUpdate, user_id: str = Depends(get_current_user)):
    update_data = {k: v for k, v in update.model_dump().items() if v is not None}
    update_data['atualizado_em'] = datetime.now(timezone.utc).isoformat()
    
    if update.status == "Concluídas":
        update_data['concluido_em'] = datetime.now(timezone.utc).isoformat()
    
    if update.pecas:
        update_data['pecas'] = [p.model_dump() for p in update.pecas]
        update_data['valor_total'] = sum(p.quantidade * p.valor_unitario for p in update.pecas)
    
    result = await db.ordens_servico.update_one(
        {"id": os_id},
        {"$set": update_data}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Ordem de serviço não encontrada")
    
    return await obter_ordem_servico(os_id, user_id)

@api_router.delete("/ordens-servico/{os_id}")
async def deletar_ordem_servico(os_id: str, user_id: str = Depends(get_current_user)):
    result = await db.ordens_servico.delete_one({"id": os_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Ordem de serviço não encontrada")
    return {"message": "Ordem de serviço deletada com sucesso"}

# Estoque Endpoints
@api_router.post("/estoque", response_model=ItemEstoque)
async def criar_item_estoque(item: ItemEstoqueCreate, user_id: str = Depends(get_current_user)):
    novo_item = ItemEstoque(**item.model_dump())
    doc = novo_item.model_dump()
    doc['criado_em'] = doc['criado_em'].isoformat()
    await db.estoque.insert_one(doc)
    return novo_item

@api_router.get("/estoque", response_model=List[ItemEstoque])
async def listar_estoque(user_id: str = Depends(get_current_user)):
    itens = await db.estoque.find({}, {"_id": 0}).to_list(1000)
    for item in itens:
        if isinstance(item.get('criado_em'), str):
            item['criado_em'] = datetime.fromisoformat(item['criado_em'])
    return itens

@api_router.put("/estoque/{item_id}", response_model=ItemEstoque)
async def atualizar_item_estoque(item_id: str, item_update: ItemEstoqueCreate, user_id: str = Depends(get_current_user)):
    result = await db.estoque.update_one(
        {"id": item_id},
        {"$set": item_update.model_dump()}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Item não encontrado")
    
    item = await db.estoque.find_one({"id": item_id}, {"_id": 0})
    if isinstance(item.get('criado_em'), str):
        item['criado_em'] = datetime.fromisoformat(item['criado_em'])
    return ItemEstoque(**item)

@api_router.delete("/estoque/{item_id}")
async def deletar_item_estoque(item_id: str, user_id: str = Depends(get_current_user)):
    result = await db.estoque.delete_one({"id": item_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Item não encontrado")
    return {"message": "Item deletado com sucesso"}

# Agenda Endpoints
@api_router.post("/agenda", response_model=EventoAgenda)
async def criar_evento_agenda(evento: EventoAgendaCreate, user_id: str = Depends(get_current_user)):
    cliente = await db.clientes.find_one({"id": evento.cliente_id}, {"_id": 0})
    if not cliente:
        raise HTTPException(status_code=404, detail="Cliente não encontrado")
    
    veiculo = await db.veiculos.find_one({"id": evento.veiculo_id}, {"_id": 0})
    if not veiculo:
        raise HTTPException(status_code=404, detail="Veículo não encontrado")
    
    # Criar evento
    novo_evento = EventoAgenda(**evento.model_dump())
    
    # Criar OS automaticamente
    total_os = await db.ordens_servico.count_documents({})
    codigo = f"OS-{total_os + 1:04d}"
    
    nova_os = OrdemServico(
        codigo=codigo,
        cliente_id=evento.cliente_id,
        cliente_nome=cliente['nome'],
        veiculo_id=evento.veiculo_id,
        veiculo_info=f"{veiculo['marca']} {veiculo['modelo']} - {veiculo['placa']}",
        descricao=evento.descricao,
        status="Aguardando"
    )
    
    doc_os = nova_os.model_dump()
    doc_os['criado_em'] = doc_os['criado_em'].isoformat()
    doc_os['atualizado_em'] = doc_os['atualizado_em'].isoformat()
    await db.ordens_servico.insert_one(doc_os)
    
    novo_evento.os_id = nova_os.id
    
    doc_evento = novo_evento.model_dump()
    doc_evento['criado_em'] = doc_evento['criado_em'].isoformat()
    doc_evento['data_inicio'] = doc_evento['data_inicio'].isoformat()
    doc_evento['data_fim'] = doc_evento['data_fim'].isoformat()
    await db.agenda.insert_one(doc_evento)
    
    return novo_evento

@api_router.get("/agenda", response_model=List[EventoAgenda])
async def listar_eventos_agenda(user_id: str = Depends(get_current_user)):
    eventos = await db.agenda.find({}, {"_id": 0}).to_list(1000)
    for evento in eventos:
        if isinstance(evento.get('criado_em'), str):
            evento['criado_em'] = datetime.fromisoformat(evento['criado_em'])
        if isinstance(evento.get('data_inicio'), str):
            evento['data_inicio'] = datetime.fromisoformat(evento['data_inicio'])
        if isinstance(evento.get('data_fim'), str):
            evento['data_fim'] = datetime.fromisoformat(evento['data_fim'])
    return eventos

@api_router.delete("/agenda/{evento_id}")
async def deletar_evento_agenda(evento_id: str, user_id: str = Depends(get_current_user)):
    result = await db.agenda.delete_one({"id": evento_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Evento não encontrado")
    return {"message": "Evento deletado com sucesso"}

# Dashboard Endpoint
@api_router.get("/dashboard")
async def get_dashboard_stats(user_id: str = Depends(get_current_user)):
    total_veiculos = await db.veiculos.count_documents({})
    total_os_abertas = await db.ordens_servico.count_documents({"status": {"$ne": "Concluídas"}})
    total_os_aguardando = await db.ordens_servico.count_documents({"status": "Aguardando"})
    total_os_concluidas = await db.ordens_servico.count_documents({"status": "Concluídas"})
    
    ultimas_os = await db.ordens_servico.find({}, {"_id": 0}).sort("criado_em", -1).limit(5).to_list(5)
    for os in ultimas_os:
        if isinstance(os.get('criado_em'), str):
            os['criado_em'] = datetime.fromisoformat(os['criado_em'])
        if isinstance(os.get('atualizado_em'), str):
            os['atualizado_em'] = datetime.fromisoformat(os['atualizado_em'])
    
    # Estatísticas mensais
    todas_os = await db.ordens_servico.find({}, {"_id": 0}).to_list(1000)
    stats_mensais = {}
    for os in todas_os:
        criado_em = os.get('criado_em')
        if isinstance(criado_em, str):
            criado_em = datetime.fromisoformat(criado_em)
        mes_ano = criado_em.strftime("%Y-%m")
        if mes_ano not in stats_mensais:
            stats_mensais[mes_ano] = {"abertas": 0, "concluidas": 0}
        if os['status'] == "Concluídas":
            stats_mensais[mes_ano]["concluidas"] += 1
        stats_mensais[mes_ano]["abertas"] += 1
    
    # Distribuição por status
    distribuicao_status = {
        "Aguardando": total_os_aguardando,
        "Em Andamento": await db.ordens_servico.count_documents({"status": "Em Andamento"}),
        "Pausada": await db.ordens_servico.count_documents({"status": "Pausada"}),
        "Concluídas": total_os_concluidas
    }
    
    # Tempo médio e custo total
    os_concluidas = [os for os in todas_os if os['status'] == 'Concluídas' and os.get('concluido_em')]
    tempo_medio_dias = 0
    if os_concluidas:
        tempos = []
        for os in os_concluidas:
            criado = os['criado_em'] if isinstance(os['criado_em'], datetime) else datetime.fromisoformat(os['criado_em'])
            concluido = os['concluido_em'] if isinstance(os['concluido_em'], datetime) else datetime.fromisoformat(os['concluido_em'])
            tempos.append((concluido - criado).days)
        tempo_medio_dias = sum(tempos) / len(tempos) if tempos else 0
    
    custo_total = sum(os.get('valor_total', 0) for os in os_concluidas)
    
    return {
        "veiculos_cadastrados": total_veiculos,
        "os_abertas": total_os_abertas,
        "os_aguardando": total_os_aguardando,
        "os_concluidas": total_os_concluidas,
        "ultimas_os": ultimas_os,
        "stats_mensais": stats_mensais,
        "distribuicao_status": distribuicao_status,
        "tempo_medio_conclusao_dias": round(tempo_medio_dias, 1),
        "custo_total_concluidas": round(custo_total, 2)
    }

# Configurações Endpoints
@api_router.get("/configuracoes", response_model=Configuracoes)
async def obter_configuracoes(user_id: str = Depends(get_current_user)):
    config = await db.configuracoes.find_one({"id": "config_principal"}, {"_id": 0})
    if not config:
        config_padrao = Configuracoes()
        await db.configuracoes.insert_one(config_padrao.model_dump())
        return config_padrao
    return Configuracoes(**config)

@api_router.put("/configuracoes", response_model=Configuracoes)
async def atualizar_configuracoes(config_update: ConfiguracoesUpdate, user_id: str = Depends(get_current_user)):
    update_data = {k: v for k, v in config_update.model_dump().items() if v is not None}
    await db.configuracoes.update_one(
        {"id": "config_principal"},
        {"$set": update_data},
        upsert=True
    )
    return await obter_configuracoes(user_id)

# Upload de Imagem
@api_router.post("/upload")
async def upload_imagem(file: UploadFile = File(...), user_id: str = Depends(get_current_user)):
    if not file.content_type.startswith('image/'):
        raise HTTPException(status_code=400, detail="Apenas imagens são permitidas")
    
    file_ext = file.filename.split('.')[-1]
    file_name = f"{uuid.uuid4()}.{file_ext}"
    file_path = UPLOADS_DIR / file_name
    
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
    
    url = f"/api/uploads/{file_name}"
    return {"url": url, "filename": file_name}

app.include_router(api_router)

# Servir arquivos de upload
app.mount("/api/uploads", StaticFiles(directory=str(UPLOADS_DIR)), name="uploads")

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
