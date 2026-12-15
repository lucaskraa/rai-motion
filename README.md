# RAI MOTION — letra em movimento
[Abra no Chrome ou Edge](https://lucaskraa.github.io/rai-motion/). Selecione uma música. O editor usa até 24 s, lê artista, título e capa do arquivo quando disponíveis e busca a voz em português, inglês, espanhol ou francês. Sem tags, use o nome Artista - Música.mp3. A capa ausente é substituída por arte tipográfica.

1. A letra sincronizada incorporada tem prioridade. Se você ativar a busca LRCLIB, somente título e artista são enviados para esse serviço; a correspondência exige duração próxima. Para usar outras tags, edite os campos e clique em Refazer letra.
2. Sem letra sincronizada, o navegador tenta transcrever com Xenova/whisper-tiny via Transformers.js (primeira execução: cerca de 65 MB do jsDelivr e Hugging Face). O aplicativo não envia o áudio. Em canto, instrumentos altos ou patois, a detecção pode falhar, omitir ou inventar palavras. Os tempos podem ser estimados por frase. Revise sempre.
3. Ao obter frases o editor prepara o MP4 automaticamente. Clique em Baixar MP4. Sem frases, corrija o idioma ou preencha o campo manualmente (segundos relativos ao recorte: 0 | Texto) e use Exportar MP4. Mudar idioma ou recorte refaz a letra. Os arquivos ficam na sessão, não feche a aba durante o processamento.

A tipografia usa a fonte Anton (licença em public/anton-LICENSE.txt); os movimentos usam energia, graves e tempos da voz. A IA transcreve, a composição usa regras. O modelo Montagem musical mantém as fotos do Unsplash em public/photos. Exportação local via WebCodecs H.264 + AAC/Mediabunny.

Desenvolvimento: Node 22+, npm ci, npm run dev, /editor.html. Testes: npm test. Publicação: npm run build, copie dist/editor.html para index.html e os demais arquivos de dist para a raiz. O servidor Node antigo não é necessário para Pages.

### Versão 0.7
A edição de referência de Bam Bam (MP4 de 62,48 s) é identificada localmente pelo SHA-256 do arquivo ou do conteúdo de mídia, tolerando remoção de metadados sem recodificar o vídeo/áudio. A capa One Two é lida no navegador do quadro de 5,9 s; marcações visuais manuais em src/reference.js substituem a transcrição Whisper. O vídeo e o som não estão no repositório. Uma nova codificação ou outro áudio não ativa esse mapa. O controle de atraso ajusta o vídeo em até ±2 s. Alterar o texto manualmente substitui a marcação personalizada pela animação geral.

### 0.8
Fontes Oswald, Bodoni Moda e Josefin Sans em public/type com licenças. Movimento mais suave. Importe LRC ou SRT com tempos relativos à faixa completa. Na compilação para Pages copie dist/type também.

### 0.9
Use Acompanhar pasta no Chrome/Edge para escolher uma subpasta de músicas. Leitura local, sem recursão, a cada 6 s com a aba ativa. A última exportação permanece disponível durante a sessão até a próxima geração. O link solicita o download, não verifica o disco. Faixas de até 60 s usam a duração total, faixas maiores começam com recorte automático de 24 s. A detecção de idioma do Whisper prioriza PT/EN/ES em caso de dúvida e pode errar; escolha o idioma ou importe letra com tempos se necessário. O fluxo automático gera um MP4 mesmo sem letra. Para Pages inclua voice-v9.js.

### 1.0
Identidade local por metadados ou nome de arquivo. Identificar pelo som é opcional e envia até 12 segundos em WAV mono a api.audd.io. Disponibilidade e cota dependem do serviço. A chave pessoal opcional fica na memória da aba. A opção LRCLIB envia artista e título (podem vir do nome do arquivo) e verifica a duração; catálogo e reconhecimento pelo som são independentes da transcrição local. Para conferir a origem da identificação veja o painel de mídia. O visual nas pausas usa a capa real quando houver, o movimento do disco e a energia por banda, exceto na edição especial de referência.

### 1.1
Prévia independente de identificação e transcrição. Teste sem áudio antes da importação. Identificar pelo som usa a posição atual da faixa (últimos 12 segundos se o cursor estiver perto do fim). Identificação automática na importação e geração automática de MP4 são opcionais e desativadas ao abrir a página. Para exportar depois da revisão clique em Exportar MP4. Se o reconhecimento falhar, tente outro trecho ou preencha a identidade manualmente.

### 1.2
Para arquivos incompletos, a primeira importação pede autorização na aba. A identificação pode consultar o AudD com até dois trechos distintos de no máximo 12 s e usar o catálogo Apple e LRCLIB com dados de texto. O álbum embutido tem prioridade; sem imagem, o editor tenta a arte retornada pelo serviço e depois o catálogo Apple. O botão de busca por título e artista não envia áudio. A prévia e o MP4 usam a mesma imagem decodificada localmente. Confira a edição do álbum antes de exportar.

### 1.3
Ao autorizar a identificação automática, a busca de letra pelo LRCLIB também é habilitada. Para buscar sem ativar o reconhecimento sonoro, use Buscar letra sincronizada. O editor compara o artista principal, o título e a duração, tolerando grafias diferentes dos convidados. O catálogo marca linhas; tempos de palavras são aproximações. O recorte descarta palavras que já terminaram. O vinil sai da capa reta, com rótulo giratório e arte de até 1200 px quando disponível. Em pausas curtas a última frase permanece e recebe um sublinhado animado.

### 1.4
Seleção de destaque em torno de 30, 60 (padrão) ou 90 segundos, ou faixa inteira dentro do limite de importação de 10 minutos. Exportar a faixa completa pode exceder a memória disponível, especialmente em 60 fps. Com letra sincronizada, compara entradas vocais, repetições e energia. Sem catálogo usa energia e batidas. Os quatro modelos usam o mesmo relógio para as legendas comuns; o mapa de referência especial continua no modelo original. Para o catálogo o ajuste automático estima um deslocamento único pelas subidas consistentes de energia nas bandas médias; não isola a voz. Tempos por palavra são estimados quando só existem linhas. Ajuste manual de 100 ms nos botões ou de 10 ms na barra.

### 1.5
A capa e o vinil só aparecem antes da primeira frase ou quando não há letra. Sem introdução instrumental, o texto tem prioridade desde o primeiro quadro. Depois da primeira entrada, intervalos recebem transições de luz e curvas inspiradas nos sulcos do vinil. Os quatro modelos aplicam movimento à frase inteira: repetição, pausa, energia e batidas determinam o efeito sem alterar o tempo do texto. Sem marcação de palavras ou barra de karaokê. A edição de referência mantém o mapa de tempos, com os novos efeitos por frase.

### 1.6
Abertura comum com capa, disco e agulha. O primeiro ataque adequado perto da descida define o contato; sem batida identificável há um tempo de referência. Se faltar introdução, a prévia e o MP4 ganham tempo antes do recorte, usando áudio anterior quando disponível e silêncio no restante. Um relógio compartilhado mantém recorte, prévia, áudio e letra alinhados quadro a quadro, incluindo o ajuste de sincronização. A prévia usa 2/3 da resolução por eixo; o MP4 mantém as dimensões do projeto. A seleção automática favorece frases inteiras e mudanças de seção; Outro destaque evita os últimos recortes. Não há garantia de identificação semântica de refrão. O áudio AAC é processado em blocos, com 128 kbps para mono e 192 kbps para estéreo.
