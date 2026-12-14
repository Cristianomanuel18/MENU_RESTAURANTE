const $=s=>document.querySelector(s);
let cacheProdutos=[];
const kz=n=>new Intl.NumberFormat("pt-AO",{maximumFractionDigits:0}).format(n)+" Kz";
function aviso(t){const m=$("#mensagem");m.textContent=t;m.classList.add("visivel");setTimeout(()=>m.classList.remove("visivel"),3000);}
document.querySelectorAll(".aba").forEach(b=>b.onclick=()=>{document.querySelectorAll(".aba").forEach(x=>x.classList.remove("ativa"));b.classList.add("ativa");$("#aba-produtos").classList.toggle("escondido",b.dataset.aba!=="produtos");$("#aba-empresa").classList.toggle("escondido",b.dataset.aba!=="empresa");});
async function carregarProdutos(){
 const r=await fetch("/api/produtos");cacheProdutos=await r.json();
 const cats=[...new Set(cacheProdutos.map(p=>p.categoria))];$("#categoriasLista").innerHTML=cats.map(c=>`<option value="${esc(c)}">`).join("");
 $("#listaProdutos").innerHTML=cacheProdutos.length?cacheProdutos.map(p=>`<article class="produto-admin"><img src="${esc(p.imagem)}" alt=""><div class="produto-admin-info"><strong>${esc(p.nome)}</strong><small>${esc(p.categoria)} · ${kz(p.preco)}</small></div><div class="acoes"><button class="btn btn-editar" data-edit="${p.id}">Editar</button><button class="btn btn-eliminar" data-del="${p.id}">Eliminar</button></div></article>`).join(""):'<p>Ainda não existem produtos. Clique em “Criar produto”.</p>';
 document.querySelectorAll("[data-edit]").forEach(b=>b.onclick=()=>editar(Number(b.dataset.edit)));
 document.querySelectorAll("[data-del]").forEach(b=>b.onclick=()=>eliminar(Number(b.dataset.del)));
}
function abrirModal(p=null){
 $("#formProduto").reset();$("#produtoId").value=p?.id||"";$("#tituloModal").textContent=p?"Editar produto":"Criar produto";$("#produtoNome").value=p?.nome||"";$("#produtoCategoria").value=p?.categoria||"";$("#produtoPreco").value=p?.preco??"";$("#previewProduto").classList.add("escondido");$("#previewProduto").dataset.atual=p?.imagem||"";$("#avisoImagem").textContent=p?"Escolha uma nova imagem apenas se quiser substituir a atual.":"Selecione uma imagem do dispositivo.";
 $("#modal").classList.remove("escondido");
}
function editar(id){const p=cacheProdutos.find(x=>x.id===id);if(p)abrirModal(p);}
async function eliminar(id){const p=cacheProdutos.find(x=>x.id===id);if(!p||!confirm(`Eliminar "${p.nome}"?`))return;const r=await fetch(`/api/produtos/${id}`,{method:"DELETE"});if(!r.ok){aviso("Não foi possível eliminar.");return;}aviso("Produto eliminado.");carregarProdutos();}
$("#novoProduto").onclick=()=>abrirModal();$("#fecharModal").onclick=()=>$("#modal").classList.add("escondido");$("#modal").onclick=e=>{if(e.target===$("#modal"))$("#modal").classList.add("escondido");};
$("#produtoImagem").onchange=e=>{const f=e.target.files[0];if(f){$("#previewProduto").src=URL.createObjectURL(f);$("#previewProduto").classList.remove("escondido");}};
$("#formProduto").onsubmit=async e=>{
 e.preventDefault();const id=$("#produtoId").value;const fd=new FormData();fd.append("nome",$("#produtoNome").value);fd.append("categoria",$("#produtoCategoria").value);fd.append("preco",$("#produtoPreco").value);
 const img=$("#produtoImagem").files[0];if(img)fd.append("imagem",img);else if(!id){aviso("Selecione a imagem do produto.");return;}
 const r=await fetch(id?`/api/produtos/${id}`:"/api/produtos",{method:id?"PUT":"POST",body:fd});
 const d=await r.json();if(!r.ok){aviso(d.detail||"Erro ao guardar produto.");return;}
 $("#modal").classList.add("escondido");aviso(id?"Produto atualizado.":"Produto criado.");carregarProdutos();
};
async function carregarEmpresa(){const r=await fetch("/api/empresa");const e=await r.json();$("#empresaNome").value=e.nome||"";if(e.logotipo){$("#previewEmpresa").src=e.logotipo;$("#previewEmpresa").hidden=false;}}
$("#empresaLogo").onchange=e=>{const f=e.target.files[0];if(f){$("#previewEmpresa").src=URL.createObjectURL(f);$("#previewEmpresa").hidden=false;}};
$("#formEmpresa").onsubmit=async e=>{e.preventDefault();const fd=new FormData();fd.append("nome",$("#empresaNome").value);const f=$("#empresaLogo").files[0];if(f)fd.append("logotipo",f);const r=await fetch("/api/empresa",{method:"PUT",body:fd});const d=await r.json();if(!r.ok){aviso(d.detail||"Erro ao guardar.");return;}aviso("Dados da empresa guardados.");};
function esc(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
carregarProdutos();carregarEmpresa();
