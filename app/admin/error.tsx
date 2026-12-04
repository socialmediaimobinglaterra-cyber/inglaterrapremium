"use client";
export default function AdminError({reset}:{reset:()=>void}) {
  return <section className="cms-panel" role="alert"><h1 className="cms-title">Não foi possível carregar esta área</h1><p className="cms-muted mb-5">Tente novamente. Se o problema continuar, confira a sessão e a conexão do ambiente.</p><button className="cms-button cms-button-primary" onClick={reset}>Tentar novamente</button></section>;
}
