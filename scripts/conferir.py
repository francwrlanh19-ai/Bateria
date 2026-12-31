#!/usr/bin/env python3
"""Abre o site montado (dist/) num navegador sem tela e confere todos os exercícios.

Uso, na raiz do repositório: python3 scripts/conferir.py dist
Passa pelos caminhos do início (Repertório, Estudo, Rudimentos e Pad) e por todos os exercícios do Estudo. As partes dos louvores só aparecem com o MP3
no aparelho: a forma delas é conferida por validar.mjs.
Precisa de Playwright com Chromium (já disponível no ambiente do Claude).
"""
import asyncio, functools, http.server, socket, sys, threading
from playwright.async_api import async_playwright


def servir(pasta):
    s = socket.socket(); s.bind(('127.0.0.1', 0)); porta = s.getsockname()[1]; s.close()
    class Silencioso(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a):
            pass
    manipulador = functools.partial(Silencioso, directory=pasta)
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', porta), manipulador)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, porta


async def conferir(pasta):
    srv, porta = servir(pasta)
    problemas, erros, total, linhas_treino = [], [], 0, 0
    async with async_playwright() as p:
        nav = await p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
        ctx = await nav.new_context(viewport={'width': 390, 'height': 844})
        await ctx.route('https://fonts.**', lambda r: r.abort())
        pg = await ctx.new_page()
        pg.on('pageerror', lambda e: erros.append(str(e)))
        await pg.goto(f'http://127.0.0.1:{porta}/')
        await pg.wait_for_timeout(1200)
        portas = await pg.locator('.porta b').all_text_contents()
        if portas != ['Repertório', 'Estudo', 'Rudimentos', 'Pad']:
            problemas.append(f'início: esperava Repertório, Estudo, Rudimentos e Pad, veio {portas}')
        # Rudimentos abre direto a categoria, com Os difíceis primeiro
        await pg.locator('.porta', has_text='Rudimentos').click(); await pg.wait_for_timeout(200)
        prim = await pg.locator('.lista-topo h2').first.text_content() if await pg.locator('.lista-topo h2').count() else ''
        if await pg.text_content('#navTit') != 'Rudimentos' or not prim.startswith('Os difíceis'):
            problemas.append(f'Rudimentos: esperava a categoria com Os difíceis primeiro, veio "{prim}"')
        await pg.go_back(); await pg.wait_for_timeout(200)
        await pg.locator('.porta').nth(0).click(); await pg.wait_for_timeout(200)
        if not await pg.get_by_text('Escolher arquivos').count():
            problemas.append('Repertório: sem o botão de escolher arquivos')
        await pg.go_back(); await pg.wait_for_timeout(200)
        await pg.locator('.porta').nth(1).click(); await pg.wait_for_timeout(200)
        # no celular cada assunto é uma dobra; o app lembra as que ficaram abertas
        for i in range(await pg.locator('.dobra > summary').count()):
            await pg.locator('.dobra > summary').nth(i).click(); await pg.wait_for_timeout(40)
        larg = await pg.evaluate('document.documentElement.scrollWidth')
        if larg > 390:
            problemas.append(f'Estudo: passa da largura do celular ({larg} px)')
        ncat = await pg.locator('.cat').count()
        for ci in range(ncat):
            cat = await pg.locator('.cat h3').nth(ci).text_content()
            await pg.locator('.cat').nth(ci).click(); await pg.wait_for_timeout(80)
            linhas = pg.locator('.ex-linha:not(.novo-linha)')
            for i in range(await linhas.count()):
                await linhas.nth(i).click(); await pg.wait_for_timeout(60)
                st = await pg.evaluate("""() => ({
                  nome: document.querySelector('#exNome').textContent,
                  svg: !!document.querySelector('#vf svg') || !document.querySelector('#foto').hidden,
                  casas: document.querySelectorAll('.g-cel,.rg-nota').length })""")
                total += 1
                if not st['svg'] or st['casas'] == 0:
                    problemas.append(f"{cat} › {st['nome']}: " + ('sem partitura' if not st['svg'] else 'grade vazia'))
                # folhas com mais de uma linha: o toque na última linha deixa só ela, e Folha toda volta
                if await pg.locator('#pecBox').is_visible():
                    linhas_treino += 1
                    q = await pg.locator('#vf svg').bounding_box()
                    await pg.locator('#vf svg').click(position={'x': q['width'] * .4, 'y': q['height'] * .8}); await pg.wait_for_timeout(60)
                    um = await pg.locator('#pecTit').text_content()
                    tem = await pg.locator('#vf svg').count()
                    await pg.locator('#pecToda').click(); await pg.wait_for_timeout(60)
                    if not um.startswith('Treinando só') or not tem or await pg.locator('#pecToda').is_visible():
                        problemas.append(f"{cat} › {st['nome']}: treinar só uma linha não funcionou ({um})")
                await pg.go_back(); await pg.wait_for_timeout(40)
            await pg.go_back(); await pg.wait_for_timeout(60)
        # toca um exercício por 1 segundo
        await pg.locator('.cat').first.click(); await pg.locator('.ex-linha').first.click()
        await pg.click('#tpPlay'); await pg.wait_for_timeout(1000); await pg.click('#tpPlay')
        await nav.close()
    srv.shutdown()
    print(f'Exercícios conferidos: {total} em {ncat} categorias ({linhas_treino} com treino de uma linha).')
    if problemas:
        print('Problemas:\n- ' + '\n- '.join(problemas))
    if erros:
        print('Erros de JavaScript:\n- ' + '\n- '.join(erros[:10]))
    if not problemas and not erros:
        print('Tudo certo.')
    return 1 if (problemas or erros) else 0


if __name__ == '__main__':
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    sys.exit(asyncio.run(conferir(sys.argv[1])))
