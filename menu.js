const $ = s => document.querySelector(s);
let produtos = [], carrinho = {}, categoriaAtiva = "Todos", empresa = {};
const kz = n => new Intl.NumberFormat("pt-AO",{maximumFractionDigits:0}).format(n) + " Kz";
async function iniciar(){
  const [p,e] = await Promise.all([fetch("/api/produtos"),fetch("/api/empresa")]);
  produtos = await p.json(); empresa = await e.json();
  $("#nomeEmpresa").textContent = empresa.nome || "Menu Digital";
  $("#empresaFolha").textContent = empresa.nome || "Restaurante";
  if(empresa.logotipo){$("#logo").src=empresa.logotipo;$("#logo").hidden=false;$("#logoFolha").src=empresa.logotipo;$("#logoFolha").hidden=false;}
  desenharCategorias(); desenharProdutos(); desenharCarrinho();
}
function desenharCategorias(){
  const cats = ["Todos",...new Set(produtos.map(p=>p.categoria))];
  $("#categorias").innerHTML = cats.map(c=>`<button class="categoria ${c===categoriaAtiva?"ativa":""}" data-cat="${esc(c)}">${esc(c)}</button>`).join("");
  document.querySelectorAll("[data-cat]").forEach(b=>b.onclick=()=>{categoriaAtiva=b.dataset.cat;desenharCategorias();desenharProdutos();});
}
function desenharProdutos(){
  const lista=produtos.filter(p=>categoriaAtiva==="Todos"||p.categoria===categoriaAtiva);
  $("#produtos").innerHTML=lista.length?lista.map(p=>`<article class="produto"><img src="${esc(p.imagem)}" alt="${esc(p.nome)}"><div class="produto-info"><h3>${esc(p.nome)}</h3><span class="cat">${esc(p.categoria)}</span><div class="produto-rodape"><span class="preco">${kz(p.preco)}</span><button class="btn btn-azul" data-add="${p.id}">Adicionar</button></div></div></article>`).join(""):'<p class="vazio">Ainda não existem produtos nesta categoria.</p>';
  document.querySelectorAll("[data-add]").forEach(b=>b.onclick=()=>{const id=Number(b.dataset.add);carrinho[id]=(carrinho[id]||0)+1;desenharCarrinho();});
}
function desenharCarrinho(){
  const itens=produtos.filter(p=>carrinho[p.id]>0);
  $("#contador").textContent=itens.reduce((s,p)=>s+carrinho[p.id],0)+" itens";
  $("#itensCarrinho").innerHTML=itens.length?itens.map(p=>`<div class="linha-item"><div><strong>${esc(p.nome)}</strong><small>${kz(p.preco)} cada</small></div><div class="quantidade"><button data-menos="${p.id}">−</button><b>${carrinho[p.id]}</b><button data-mais="${p.id}">+</button></div></div>`).join(""):'<p class="vazio">Ainda não selecionou produtos.</p>';
  const total=itens.reduce((s,p)=>s+p.preco*carrinho[p.id],0);$("#total").textContent=kz(total);
  document.querySelectorAll("[data-menos]").forEach(b=>b.onclick=()=>{const id=b.dataset.menos;carrinho[id]--;if(carrinho[id]<=0)delete carrinho[id];desenharCarrinho();});
  document.querySelectorAll("[data-mais]").forEach(b=>b.onclick=()=>{const id=b.dataset.mais;carrinho[id]++;desenharCarrinho();});
}
$("#pronto").onclick=()=>{
  const itens=produtos.filter(p=>carrinho[p.id]>0);
  if(!itens.length){alert("Selecione pelo menos um produto.");return;}
  $("#resumo").innerHTML=itens.map(p=>`<div class="resumo-linha"><div><strong>${esc(p.nome)}</strong><small>${carrinho[p.id]} × ${kz(p.preco)}</small></div><strong>${kz(carrinho[p.id]*p.preco)}</strong></div>`).join("");
  $("#totalFolha").textContent=$("#total").textContent;
  $(".container").classList.add("escondido");$(".topo").classList.add("escondido");$("#folha").classList.remove("escondido");window.scrollTo(0,0);
};
$("#voltar").onclick=()=>{$("#folha").classList.add("escondido");$(".container").classList.remove("escondido");$(".topo").classList.remove("escondido");window.scrollTo(0,0);};
function esc(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
iniciar().catch(()=>$("#produtos").innerHTML='<p class="vazio">Não foi possível carregar o menu. Tente novamente.</p>');
