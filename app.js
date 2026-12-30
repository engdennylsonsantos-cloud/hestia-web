(() => {
  const header = document.querySelector('[data-header]');
  const menuBtn = document.querySelector('[data-menu-btn]');
  const menu = document.querySelector('[data-mobile-menu]');

  /* Cabeçalho com fundo depois do primeiro trecho */
  const onScroll = () => {
    if (!header) return;
    header.classList.toggle('scrolled', window.scrollY > 16);
  };
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* Menu móvel */
  const fecharMenu = () => {
    if (!menu || !menuBtn) return;
    menu.hidden = true;
    document.body.classList.remove('menu-open');
    menuBtn.setAttribute('aria-expanded', 'false');
    menuBtn.setAttribute('aria-label', 'Abrir menu');
  };

  if (menu && menuBtn) {
    menuBtn.addEventListener('click', () => {
      const aberto = menuBtn.getAttribute('aria-expanded') === 'true';
      menu.hidden = aberto;
      document.body.classList.toggle('menu-open', !aberto);
      menuBtn.setAttribute('aria-expanded', String(!aberto));
      menuBtn.setAttribute('aria-label', aberto ? 'Abrir menu' : 'Fechar menu');
    });

    menu.addEventListener('click', (e) => {
      if (e.target.closest('a')) fecharMenu();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') fecharMenu();
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth > 1080) fecharMenu();
    });
  }

  /* Revelação suave ao rolar */
  const alvos = document.querySelectorAll('[data-reveal]');
  if ('IntersectionObserver' in window) {
    const observador = new IntersectionObserver(
      (entradas) => {
        for (const entrada of entradas) {
          if (entrada.isIntersecting) {
            entrada.target.classList.add('is-in');
            observador.unobserve(entrada.target);
          }
        }
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.08 },
    );
    alvos.forEach((el) => observador.observe(el));
  } else {
    alvos.forEach((el) => el.classList.add('is-in'));
  }

  /* Ano do rodapé */
  const ano = document.querySelector('[data-year]');
  if (ano) ano.textContent = String(new Date().getFullYear());

  /* Versões do GitHub Releases: a página lê as releases publicadas, então cada versão nova aparece sozinha,
     sem republicar o site. Se a API falhar, ficam os dados escritos no HTML (última versão conhecida). */
  (() => {
    const REPO = 'engdennylsonsantos-cloud/Hestia';
    const BASE = `https://github.com/${REPO}/`;
    const secao = document.getElementById('baixar');
    if (!secao || !('fetch' in window)) return;

    const el = (sel) => secao.querySelector(sel);
    const seguro = (url) => typeof url === 'string' && url.startsWith(BASE) && !/[\s"'<>]/.test(url);
    const dataBr = (iso) => {
      const d = new Date(iso);
      if (Number.isNaN(d.getTime())) return '';
      return d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'America/Sao_Paulo' });
    };
    const mb = (bytes) => (bytes >= 1048576 ? `${Math.round(bytes / 1048576)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`);
    const ativo = (r, padrao) => (r.assets || []).find((a) => padrao.test(a.name || '') && seguro(a.browser_download_url));
    const PLATAFORMAS = {
      win: /x64-setup\.exe$/i,
      appimage: /\.AppImage$/i,
      deb: /\.deb$/i,
      rpm: /\.rpm$/i,
      dmg: /\.dmg$/i,
    };
    const rotulo = (r) => String(r.name || r.tag_name || '').replace(/^hestia\s*/i, '') || String(r.tag_name || '');

    const linha = (r) => {
      const li = document.createElement('li');
      const nome = document.createElement('span');
      nome.className = 'dl-v';
      nome.textContent = rotulo(r);
      if (r.prerelease) {
        const tag = document.createElement('span');
        tag.className = 'dl-tag';
        tag.textContent = 'pré-lançamento';
        nome.appendChild(tag);
      }
      const data = document.createElement('span');
      data.className = 'dl-d';
      data.textContent = dataBr(r.published_at || r.created_at);
      const links = document.createElement('span');
      links.className = 'dl-links';
      for (const [chave, rot] of [['win', 'Windows'], ['appimage', 'Linux'], ['dmg', 'macOS']]) {
        const arq = ativo(r, PLATAFORMAS[chave]);
        if (!arq) continue;
        const a = document.createElement('a');
        a.href = arq.browser_download_url;
        a.textContent = `${rot} · ${mb(arq.size)}`;
        links.appendChild(a);
      }
      const notas = document.createElement('a');
      notas.className = 'dl-notas-btn';
      notas.href = seguro(r.html_url) ? r.html_url : `${BASE}releases`;
      notas.target = '_blank';
      notas.rel = 'noopener';
      notas.textContent = 'Ler notas';
      notas.dataset.notasTag = r.tag_name;
      li.append(nome, data, notas, links);
      return li;
    };

    const aplicar = (releases) => {
      const publicadas = releases
        // Só versões do programa: páginas de recursos (ex.: recursos-hdri) também são releases no GitHub.
        .filter((r) => r && !r.draft && /^v\d/.test(r.tag_name || ''))
        .sort((a, b) => new Date(b.published_at || 0) - new Date(a.published_at || 0));
      const estaveis = publicadas.filter((r) => !r.prerelease);
      const ultima = estaveis[0] || publicadas[0];
      if (!ultima) return;

      const titulo = el('[data-dl-version]');
      if (titulo) titulo.textContent = `Hestia ${ultima.tag_name}`;
      const data = el('[data-dl-date]');
      if (data) data.textContent = dataBr(ultima.published_at || ultima.created_at);
      for (const [chave, padrao] of Object.entries(PLATAFORMAS)) {
        const link = el(`[data-dl-asset="${chave}"]`);
        if (!link) continue;
        const arq = ativo(ultima, padrao);
        if (arq) {
          link.href = arq.browser_download_url;
          const tam = el(`[data-dl-size="${chave}"]`);
          if (tam) tam.textContent = `· ${mb(arq.size)}`;
        } else {
          link.href = `${BASE}releases/latest`;
        }
      }
      const notas = el('[data-dl-notes]');
      if (notas && seguro(ultima.html_url)) notas.href = ultima.html_url;
      if (notas) notas.dataset.notasTag = ultima.tag_name;
      if (window.hestiaNotas) window.hestiaNotas.registrar(publicadas);

      const lista = el('[data-dl-list]');
      if (!lista) return;
      const anteriores = publicadas.filter((r) => r !== ultima);
      lista.textContent = '';
      if (!anteriores.length) {
        const vazio = document.createElement('li');
        vazio.className = 'dl-empty';
        vazio.textContent = 'Esta é a primeira versão publicada.';
        lista.appendChild(vazio);
        return;
      }
      for (const r of anteriores) lista.appendChild(linha(r));
    };

    /* Sem rede ou sem API: mostra as versões anteriores a partir das notas embutidas no HTML. */
    const embutidas = (() => {
      try {
        return JSON.parse(document.getElementById('notas-embutidas')?.textContent || '{}');
      } catch {
        return {};
      }
    })();
    const daCopia = () => {
      const lista = el('[data-dl-list]');
      const titulo = el('[data-dl-version]');
      const atual = titulo ? titulo.textContent.replace(/^Hestia\s*/, '').replace(/^v?/, 'v') : '';
      const itens = Object.entries(embutidas)
        .filter(([tag]) => tag !== atual)
        .sort((a, b) => new Date(b[1].data || 0) - new Date(a[1].data || 0))
        .map(([tag, v]) => ({ tag_name: tag, name: tag, html_url: v.url, published_at: v.data, assets: [] }));
      if (!lista || !itens.length) return;
      lista.textContent = '';
      for (const r of itens) lista.appendChild(linha(r));
    };
    daCopia();

    const CHAVE = 'hestia:releases';
    try {
      const guardado = JSON.parse(sessionStorage.getItem(CHAVE) || 'null');
      if (guardado && Date.now() - guardado.em < 10 * 60 * 1000 && Array.isArray(guardado.dados)) {
        aplicar(guardado.dados);
        return;
      }
    } catch {
      /* sessionStorage indisponível: segue para a rede */
    }

    fetch(`https://api.github.com/repos/${REPO}/releases?per_page=30`, { headers: { Accept: 'application/vnd.github+json' } })
      .then((resp) => (resp.ok ? resp.json() : Promise.reject(new Error(String(resp.status)))))
      .then((dados) => {
        if (!Array.isArray(dados)) return;
        aplicar(dados);
        try {
          sessionStorage.setItem(CHAVE, JSON.stringify({ em: Date.now(), dados }));
        } catch {
          /* sem cache */
        }
      })
      .catch(() => {
        /* mantém a última versão conhecida escrita no HTML */
      });
  })();
})();


/* Destaques: sistema do visitante, troca de vistas, brilho nos cards e inclinação da capa */
(() => {
  const reduzir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ua = navigator.userAgent || '';
  const uad = navigator.userAgentData;
  const plataforma = (uad && uad.platform) || navigator.platform || '';
  const movel = /Android|iPhone|iPad|iPod/i.test(ua) || Boolean(uad && uad.mobile);
  const sistema = movel
    ? 'movel'
    : /Win/i.test(plataforma) || /Windows/i.test(ua)
      ? 'win'
      : /Mac/i.test(plataforma) || /Macintosh/i.test(ua)
        ? 'mac'
        : /Linux|X11/i.test(ua)
          ? 'linux'
          : null;

  const rotulos = { win: 'Baixar para Windows', mac: 'Baixar para macOS', linux: 'Baixar para Linux', movel: 'Ver downloads' };
  const heroDl = document.getElementById('hero-dl');
  if (heroDl && sistema && rotulos[sistema]) heroDl.textContent = rotulos[sistema];

  const secao = document.getElementById('baixar');
  if (secao && sistema) {
    const grade = secao.querySelector('.dl-platforms');
    if (sistema === 'movel') {
      const dl = secao.querySelector('.dl-grid');
      if (dl) {
        const aviso = document.createElement('p');
        aviso.className = 'dl-mobile';
        aviso.textContent = 'Você está no celular. Os instaladores são para computador; a visualização funciona aqui, e a edição é melhor no computador.';
        dl.before(aviso);
      }
    } else if (grade) {
      const alvo = grade.querySelector(`[data-os="${sistema}"]`);
      if (alvo) {
        alvo.classList.add('is-recommended');
        const selo = document.createElement('span');
        selo.className = 'dl-rec';
        selo.textContent = 'Recomendado para você';
        alvo.querySelector('h4').appendChild(selo);
        grade.prepend(alvo);
      }
    }
  }

  const vistas = document.querySelector('[data-views]');
  if (vistas) {
    const botoes = vistas.querySelectorAll('[data-view]');
    const imagens = vistas.querySelectorAll('[data-view-img]');
    const legenda = vistas.querySelector('[data-view-cap]');
    const ativar = (nome) => {
      botoes.forEach((b) => {
        const on = b.dataset.view === nome;
        b.classList.toggle('is-on', on);
        b.setAttribute('aria-selected', String(on));
      });
      imagens.forEach((i) => i.classList.toggle('is-on', i.dataset.viewImg === nome));
      const img = vistas.querySelector(`[data-view-img="${nome}"]`);
      if (legenda && img) legenda.textContent = img.dataset.cap || '';
    };
    botoes.forEach((b) => b.addEventListener('click', () => ativar(b.dataset.view)));
  }

  if (reduzir || !window.matchMedia('(hover: hover)').matches) return;

  document.querySelectorAll('.card, .dl-latest, .dl-card, .plate').forEach((c) => {
    c.classList.add('spot');
    c.addEventListener('pointermove', (e) => {
      const r = c.getBoundingClientRect();
      c.style.setProperty('--mx', `${e.clientX - r.left}px`);
      c.style.setProperty('--my', `${e.clientY - r.top}px`);
    });
  });

  const capa = document.querySelector('.product');
  const foto = capa && capa.querySelector('picture');
  if (foto) {
    capa.addEventListener('pointermove', (e) => {
      const r = capa.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      foto.style.transform = `perspective(1400px) rotateX(${(-y * 4).toFixed(2)}deg) rotateY(${(x * 6).toFixed(2)}deg)`;
    });
    capa.addEventListener('pointerleave', () => {
      foto.style.transform = '';
    });
  }
})();


/* Notas da versão em um modal, sem sair do site.
   O texto vem do corpo da release no GitHub (já baixado com a lista de versões) e, se a API falhar,
   da cópia embutida no HTML. Sem nenhum dos dois, o link segue para a página da release. */
(() => {
  const embutidas = (() => {
    try {
      return JSON.parse(document.getElementById('notas-embutidas')?.textContent || '{}');
    } catch {
      return {};
    }
  })();
  const notas = new Map(Object.entries(embutidas).map(([tag, v]) => [tag, v]));
  const dataBr = (iso) => {
    const d = new Date(iso);
    return Number.isNaN(d.getTime())
      ? ''
      : d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'America/Sao_Paulo' });
  };

  window.hestiaNotas = {
    registrar(releases) {
      for (const r of releases) {
        if (r && r.tag_name && typeof r.body === 'string' && r.body.trim()) {
          notas.set(r.tag_name, { corpo: r.body, url: r.html_url, data: r.published_at || r.created_at });
        }
      }
    },
  };

  /* Markdown mínimo e seguro: títulos, listas, negrito, itálico, código e links https. Nada de innerHTML. */
  const inline = (pai, texto) => {
    const re = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\(https:\/\/[^\s)]+\)|\*[^*\s][^*]*\*)/g;
    let ultimo = 0;
    for (const m of texto.matchAll(re)) {
      if (m.index > ultimo) pai.append(texto.slice(ultimo, m.index));
      const t = m[0];
      let no;
      if (t.startsWith('**')) {
        no = document.createElement('strong');
        no.textContent = t.slice(2, -2);
      } else if (t.startsWith('`')) {
        no = document.createElement('code');
        no.textContent = t.slice(1, -1);
      } else if (t.startsWith('[')) {
        const fim = t.indexOf('](');
        no = document.createElement('a');
        no.textContent = t.slice(1, fim);
        no.href = t.slice(fim + 2, -1);
        no.target = '_blank';
        no.rel = 'noopener';
      } else {
        no = document.createElement('em');
        no.textContent = t.slice(1, -1);
      }
      pai.append(no);
      ultimo = m.index + t.length;
    }
    if (ultimo < texto.length) pai.append(texto.slice(ultimo));
  };

  const renderizar = (destino, md) => {
    destino.textContent = '';
    let lista = null;
    let par = null;
    const fecha = () => {
      lista = null;
      par = null;
    };
    for (const bruta of md.replace(/\r/g, '').split('\n')) {
      const linha = bruta.trimEnd();
      let m;
      if (!linha.trim()) {
        fecha();
      } else if ((m = /^(#{1,3})\s+(.*)$/.exec(linha))) {
        fecha();
        const h = document.createElement(m[1].length === 1 ? 'h2' : m[1].length === 2 ? 'h3' : 'h4');
        inline(h, m[2]);
        destino.appendChild(h);
      } else if ((m = /^\s*[-*]\s+(.*)$/.exec(linha))) {
        par = null;
        if (!lista) {
          lista = document.createElement('ul');
          destino.appendChild(lista);
        }
        const li = document.createElement('li');
        inline(li, m[1]);
        lista.appendChild(li);
      } else {
        lista = null;
        if (!par) {
          par = document.createElement('p');
          destino.appendChild(par);
        } else {
          par.append(' ');
        }
        inline(par, linha.trim());
      }
    }
  };

  let modal = null;
  let abertoPor = null;

  const montar = () => {
    modal = document.createElement('div');
    modal.className = 'notas-modal';
    modal.hidden = true;
    modal.innerHTML =
      '<div class="notas-fundo" data-notas-fechar></div>' +
      '<div class="notas-caixa" role="dialog" aria-modal="true" aria-labelledby="notas-titulo" tabindex="-1">' +
      '<header class="notas-topo"><div><p class="notas-eyebrow" data-notas-data></p><p class="notas-titulo" id="notas-titulo">Notas da versão</p></div>' +
      '<button type="button" class="notas-x" aria-label="Fechar" data-notas-fechar><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 3l10 10M13 3 3 13"/></svg></button></header>' +
      '<div class="notas-corpo" data-notas-corpo></div>' +
      '<footer class="notas-pe"><a class="btn btn-ghost btn-small" data-notas-gh target="_blank" rel="noopener">Ver no GitHub ↗</a>' +
      '<button type="button" class="btn btn-solid btn-small" data-notas-fechar>Fechar</button></footer></div>';
    document.body.appendChild(modal);
    modal.addEventListener('click', (e) => {
      if (e.target.closest('[data-notas-fechar]')) fechar();
    });
  };

  const fechar = () => {
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    document.documentElement.classList.remove('notas-aberto');
    if (abertoPor) abertoPor.focus();
  };

  const abrir = (tag, ancora) => {
    const n = notas.get(tag);
    if (!n) return false;
    if (!modal) montar();
    abertoPor = ancora;
    modal.querySelector('#notas-titulo').textContent = `Hestia ${tag.replace(/^v/, '')}: notas da versão`;
    modal.querySelector('[data-notas-data]').textContent = n.data ? `Publicada em ${dataBr(n.data)}` : 'Notas da versão';
    const corpo = modal.querySelector('[data-notas-corpo]');
    renderizar(corpo, n.corpo.replace(/\r/g, '').replace(/^#\s+.*\n+/, ''));
    corpo.scrollTop = 0;
    const gh = modal.querySelector('[data-notas-gh]');
    gh.href = n.url || `https://github.com/engdennylsonsantos-cloud/Hestia/releases/tag/${tag}`;
    modal.hidden = false;
    document.documentElement.classList.add('notas-aberto');
    modal.querySelector('.notas-caixa').focus();
    return true;
  };

  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[data-notas-tag]');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    if (abrir(a.dataset.notasTag, a)) e.preventDefault();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') fechar();
  });

  /* Apoie: copiar Pix (copia e cola ou chave) */
  (() => {
    const botoes = document.querySelectorAll('[data-copiar-pix]');
    if (!botoes.length) return;

    const copiar = async (texto) => {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(texto);
        return;
      }
      const campo = document.createElement('textarea');
      campo.value = texto;
      campo.setAttribute('readonly', '');
      campo.style.position = 'fixed';
      campo.style.opacity = '0';
      document.body.appendChild(campo);
      campo.select();
      const ok = document.execCommand('copy');
      campo.remove();
      if (!ok) throw new Error('copy falhou');
    };

    botoes.forEach((botao) => {
      const painel = botao.closest('.doar-panel');
      const status = painel && painel.querySelector('[data-copiar-status]');
      const chaveEl = painel && painel.querySelector('[data-pix-chave]');
      let timer = 0;

      botao.addEventListener('click', async () => {
        const tipo = botao.dataset.copiarPix;
        const texto =
          tipo === 'copia' ? botao.dataset.pixCopiaCola : chaveEl ? chaveEl.textContent.trim() : '';
        if (!texto) return;
        try {
          await copiar(texto);
          if (status) {
            status.textContent =
              tipo === 'copia'
                ? 'Pix copia e cola copiado. Cole no seu banco.'
                : 'Chave Pix copiada.';
          }
        } catch {
          if (status) status.textContent = 'Não foi possível copiar. Selecione o texto e copie à mão.';
        }
        window.clearTimeout(timer);
        timer = window.setTimeout(() => {
          if (status) status.textContent = '';
        }, 4000);
      });
    });
  })();
})();
