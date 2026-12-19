'use strict';
const el=id=>document.getElementById(id);
const convite=location.hash.slice(1);
let ficha=null,busy=false,liberado=false;
const endpoint='https://script.google.com/macros/s/AKfycbxa5lYHDL1qhP7MOad4TzuJ5ff7HI_7_PMKwB2d5gxNVWFJTJuktcyqL6FswLvMS9c0/exec';
function fechar(){
  liberado=false;
  el('aberta').hidden=true;
  el('formulario').open=false;
  if(ficha)ficha.remove();
  ficha=null;
}
let atualizarDia=false;
function mostrarFaixa(f){
  el('fx').hidden=!f;
  atualizarDia=!!f?.hoje;
  if(!f)return;
  el('fxIntervalo').textContent='Apresente-se entre '+f.de+' e '+f.ate+' (Recife)';
  const estado={chamado:'Você foi chamado. Confira o painel.',em_atendimento:'Em atendimento.',concluido:'Atendimento encerrado.'};
  el('fxEstimativa').textContent=f.status?(estado[f.status]||'Confira a situação com a recepção.'):
    f.inicio?'Atendimento previsto entre '+f.inicio+' e '+f.fim+'. '+(f.atualizada?'Atualizado às '+f.atualizada+'. ':'Estimativa inicial. ')+(f.preparo?'Inclui o tempo até a sala estar pronta.':''):'Previsão temporariamente indisponível.';
}
el('fxRever').onclick=()=>consultar('ver');
setInterval(()=>{if(atualizarDia&&liberado&&!document.hidden&&!ficha)consultar('ver')},60000);
async function consultar(op){
  if(busy)return;
  busy=true;
  const ctrl=new AbortController(),timeout=setTimeout(()=>ctrl.abort(),22000);
  el('confirmar').disabled=true;el('rever').hidden=true;
  try{
    if(!/^[a-f0-9]{64}$/.test(convite)){fechar();el('status').textContent='Abra o link individual fornecido pela clínica.';return}
    const resp=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'text/plain'},body:JSON.stringify({acao:'agenda_antecipada',op,convite}),signal:ctrl.signal,cache:'no-store',credentials:'omit'});
    if(!resp.ok)throw Error();
    const r=await resp.json();
    if(!r.ok||r.aguarde){
      fechar();el('rever').hidden=false;
      el('status').textContent=r.aguarde?'Acesso programado para '+r.aguarde.split('-').reverse().join('/')+' às 00h de Recife. Volte pelo mesmo link.':'Acesso indisponível. Confira com a clínica se o expediente ou o link mudou.';
      return;
    }
    el('data').textContent=r.dia.split('-').reverse().join('/')+' · '+(r.hora||(r.periodo==='manha'?'Manhã':'Tarde'));
    el('confirmar').hidden=!!r.presenca;el('confirmado').hidden=!r.presenca;
    el('status').textContent='Consulta confirmada na agenda';
    mostrarFaixa(r.faixa);liberado=true;el('aberta').hidden=false;
  }catch{
    el('fxEstimativa').textContent='Previsão sem atualização.';
    el('status').textContent='Não foi possível atualizar. Confira a conexão e tente novamente.';
    el('rever').hidden=false;
  }finally{clearTimeout(timeout);busy=false;el('confirmar').disabled=false}
}
el('confirmar').onclick=()=>consultar('presenca');
el('rever').onclick=()=>consultar('ver');
el('formulario').ontoggle=async()=>{
  const aberto=el('formulario').open;
  if(aberto&&!ficha&&liberado){
    ficha=document.createElement('iframe');
    ficha.title='Ficha clínica de Palmares';ficha.referrerPolicy='no-referrer';
    ficha.src='/pre-atendimento/?via=fila&antecipada=1';
    el('formulario').appendChild(ficha);
  }
  el('titulo').textContent=aberto?'← Voltar à sala sem apagar':'Continuar minha ficha';
};
window.addEventListener('message',e=>{
  if(e.origin!==location.origin||!ficha||e.source!==ficha.contentWindow||e.data!=='palmares-ficha-enviada')return;
  el('formulario').hidden=true;el('formulario').open=false;el('enviada').hidden=false;
  ficha.remove();ficha=null;
});
window.addEventListener('hashchange',()=>location.reload());
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!ficha)consultar('ver')});
consultar('ver');
