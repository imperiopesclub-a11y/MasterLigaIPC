
import React from 'react';
import {
  Home,
  ChevronRight,
  Gavel,
  Bell,
} from "lucide-react";
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Separator } from '@/components/ui/separator';
import HeaderProfileMenu from '@/components/layout/header-profile-menu';

const rules = [
    {
        title: 'Artigo 1 “CONDUTA”',
        content: [
            'Responsabilidade, respeito e Fair-play – A responsabilidade, respeito e fair-play são três princípios fundamentais deste grupo. Aqui todos utilizam uma linguagem correta e respeitável, temos um comportamento amigável e utilizamos este grupo (whatsApp) para nos divertir. Deste modo não serão aceitos, nenhuma falta de educação de qualquer espécie, quer seja pela utilização de linguagem imprópria (Palavrões), má conduta nos jogos, comportamentos incorretos ou outros. Não é permitido postagens de caráter ofensivos, raciais, sexuais (pornográficos), religiosos, etc.',
            'Cada caso é um caso, e todos terão de ser devidamente analisados e julgados, contudo os administradores reservam-se no direito de utilizar todo o tipo de sanções para penalizar os infratores.'
        ]
    },
    {
        title: 'Artigo 2 “CONDIÇÕES DE JOGO”',
        content: [
            'Partidas dos torneios são jogadas através do Lobby de amistosos Online do Game com as seguintes configurações para criação de sala:',
            '2.1 - Tempo de jogo - 10 minutos;',
            '2.2 - Condições climáticas – seco e noite;',
            '2.3 - Não há prorrogação nem pênaltis, exceto jogos a eliminar;',
            '2.4 - Estádio a escolha dos games;',
            '2.5 - Bola de cores claras;',
            '2.6 - Os resultados devem ser colocados no grupo WhatsApp de forma a serem confirmados por ambos os jogadores, e sempre postando FOTOS MELHOR EM CAMPO, GOLS, ASSISTÊNCIA E CARTÕES. Caso apenas um jogador confirme o resultado e o outro se abstenha, será esse o resultado de jogo. O jogador que se absteve fica proibido de reclamar do resultado futuramente nesse caso.',
            '2.7 - Sempre RESPEITAR o mando de jogo que se encontra na PLANILHA disponibilizada pelos ADMS;',
            '2.8 - Para mais fácil agendamento dos jogos, estes deverão ser preferencialmente realizados no grupo (WhatsApp), e também sempre poderão chamar o adversário no privado (a critério dos games) comunicando sempre os ADM se o adversário não der nenhuma satisfação;',
            '2.9 - O horário e dia da disputa dos jogos são acordados entre jogadores dentro dos prazos e regras estabelecidas dos torneios pelos administradores;',
            '2.10 - Critérios de desempate. Aplica-se as regras utilizadas em cada campeonato;',
            '2.11 - TORNEIOS de pontos corridos deverá executar primeiro todos os jogos do TURNO (ida) no prazo estabelecido pelos ADMS, NÃO podendo adiantar os jogos do RETURNO (volta), o descumprimento acarreta em W.O. para ambos os games. Se os games insistirem em quebrar as regras em sequência acarretam em perda de 3 (três) pontos na tabela;',
            '2.12 - Prazo dos jogos em TORNEIOS de pontos corridos de TURNO e RETURNO, será determinado pelos ADMS, não podendo jogar o RETURNO sem ter terminado o TURNO.'
        ]
    },
    {
        title: 'Artigo 3 “ABANDONOS”',
        content: [
            '3.1 - Em caso de abandono de um membro durante um torneio todos os jogos desse membro, por realizar, devem ser anulados e será aplicada uma derrota por 1- 0 em todos os jogos, com exceção a aplicação desta regra nos casos em que o membro que abandone seja substituído por outro membro, assumindo os placares existentes e jogando as partidas restantes caso no qual os resultados dos jogos do TORNEIO em questão.',
            '3.2 - Desistência injustificada de torneio – Será considerada desistência injustificada do torneio o não comparecimento a determinado número de jogos ou a saída comunicada sem justificação plausível, e a falta de comunicação com os administradores e também com os games. Neste caso o membro que incorrer nesta grave falta ficará proibido de se inscrever em outros torneios durante um período mínimo de 30 dias ou 2 torneios.',
            '3.3 - Desistência justificada de torneio – Será considerada desistência justificada de torneio o abandono de um torneio por um membro que seja prontamente justificada, desde que a justificação seja plausível. Neste caso não haverá qualquer sanção a aplicar.',
            '3.4 - Inscrição sem comparência – Qualquer membro que se inscreva num torneio e depois não mais compareça, será penalizado, e ficará sem poder inscrever-se em torneios durante pelo menos 1 mês. Excetua-se a aplicação desta regra nos casos em que o membro em falta não tenha confirmado a presença por esquecimento, nesses casos a sanção vai do simples aviso a 2 semanas de suspensão.',
            '3.5 - LAG durante os jogos -- Relativamente ao LAG fica determinado que nos jogos onde existe LAG, o jogador que se sente prejudicado deve comunicar essa situação imediatamente ao seu adversário, e no grupo, de preferência nos primeiros 20 a 30 minutos de jogo. Caso isso não aconteça o jogo não deve ser repetido, a não ser que haja acordo entre ambos os games nesse sentido.',
            '3.6 – Não é permitido o abandono de partidas, independentemente do tempo restante ou do placar da partida, Caso haja abandono da PARTIDA iniciada, levará W.O. automaticamente, ""salvo"" se for item 3.5 e justificado (combinado) entre os PLAYERS. Se iniciou uma partida termine. Caso ocorra qualquer tipo de dificuldade de conexão o jogador deve comunicar aos administradores o ocorrido através do grupo, WhatsApp o mais rápido possível.'
        ]
    },
    {
        title: 'Artigo 4 “PLATAFORMA”',
        content: [
            '4.1 - Plataforma de geração de JOGOS, SORTEIOS, DRAFT ETC, será em cima do GOOGLE PLANILHAS, onde será disponibilizado o LINK de acesso;',
            '4.2 - É de obrigação dos PLAYERS, mandar no grupo especifico do Whatsapp as FOTOS de jogo, como: MELHOR EM CAMPO, GOLS, ASSISTÊNCIA E CARTÕES;',
            '4.3 - Resultados e confirmação dos mesmos. Os resultados dos jogos fica de RESPONSABILIDADE do VENCEDOR do jogo, em caso de EMPATE, o MANDANTE tem OBRIGAÇÃO do preenchimento, não havendo o preenchimento dentro do prazo estabelecido pelos ADMS, poderá ser PUNIDO com perdas: PONTOS, PREMIAÇÃO DO JOGO(PP), FICAR IMPEDIDO DE PARTICIPAR DE NEGOCIATAS E DRAFT. Havendo necessidade de correção dos resultados, a mesma deverá ser feita apenas pelos administradores, sendo que as duas partes devem estar de acordo com o novo resultado.  Esse critério sempre será válido, a não ser que uma das partes apresente uma justificação muito plausível e consensual.'
        ]
    },
    {
        title: 'Artigo 5 “CRITERIOS DE W.O.”',
        content: [
            'Embora casos isolados possam ser analisados pelos administradores dos torneios (problemas que variem de técnicos à pessoais), em geral, aplicam-se os critérios abaixo:',
            '5.1 - Os horários para realização das partidas devem ser combinados no whatsApp. Apenas os meios determinados serão utilizados para realização do critério de WO, e será sempre pelo placar mínimo de 1 x 0;',
            '5.2 - Os participantes que não responderem as solicitações dos adversários sofrerão punição de W.O;',
            '5.3 - Os participantes que não disponibilizarem de horários só serão punidos de W.O, em caso de não justificativa plausível e com antecedência;',
            '5.4 - Os participantes que não realizarem a partida no horário combinado por 2 ou mais vezes sofrerão punição de W.O;'
        ]
    },
    {
        title: 'Artigo 6 “TRANSFERÊNCIAS, LEILÕES E DISPENSAS”',
        content: [
            '6.1 - Janela de Transferências: O mercado só estará aberto durante os períodos definidos pelo administrador na página de "Configurações". Fora deste período, nenhuma negociação (compra, empréstimo, troca) pode ser iniciada.',
            '6.2 - Propostas de Compra e Empréstimo: Os managers podem fazer propostas por jogadores listados para venda ou empréstimo. A proposta é enviada para o time vendedor e fica pendente na página "Propostas". O time vendedor pode aceitar ou recusar. Se aceita, a transferência do jogador e do valor é processada automaticamente.',
            '6.3 - Trocas: Os managers podem propor trocas envolvendo múltiplos jogadores e valores em dinheiro com outra equipe. A proposta deve ser revisada e confirmada antes de ser enviada. A outra parte receberá a proposta e poderá aceitá-la ou recusá-la.',
            '6.4 - Leilões: Jogadores de elite (Overall 85+) sem clube, ou outros jogadores definidos pelo administrador, só podem ser adquiridos via leilão. O administrador configura o leilão, selecionando os jogadores e a ordem dos lances. O leilão ocorre em tempo real, com cada manager tendo um tempo limitado para fazer um lance ou passar a vez. O maior lance ao final da rodada de um jogador vence.',
            '6.5 - Dispensas de Jogadores: Um manager pode dispensar um jogador de seu elenco a qualquer momento através da página "Plantel". Ao dispensar um jogador, o manager recebe 10% do valor de mercado do atleta como compensação financeira. Jogadores emprestados podem ter seu empréstimo encerrado, retornando ao clube de origem sem compensação financeira.'
        ]
    },
    {
        title: 'Artigo 7 “DRAFT DE ELENCOS”',
        content: [
            '7.1 - Geração dos Packs: O Draft de Elencos é gerado a partir da lista de "Jogadores Livres" (Agentes Livres) importada pelo administrador. O sistema cria packs (elencos) balanceados para serem sorteados entre os participantes.',
            '7.2 - Composição dos Packs: Cada pack é formado por 20 jogadores, seguindo uma distribuição rigorosa para garantir o equilíbrio entre as equipes:',
            '   - Composição por Posição: Goleiros (GK): 2, Zagueiros (CB): 4, Laterais (RB/LB): 2 de cada, Volantes/Meias (DMF/CMF): 2, Alas (RMF/LMF): 2, Meia Atacante (AMF): 1, Pontas/Seg. Atacantes: 3, Centroavantes (CF): 2.',
            '   - Distribuição por "Bola" (Overall): 2 Bolas Brancas (Overall <= 69), 5 Bolas Bronze (Overall 70-74), 6 Bolas Prata (Overall 75-79), 6 Bolas Ouro (Overall 80-84), 1 Bola Preta (Overall 85+).',
            '7.3 - Atribuição: Após a geração, os packs são sorteados e atribuídos aleatoriamente aos participantes ativos da liga. Uma vez confirmado, o elenco do pack substitui o elenco anterior do participante.',
            '7.4 - Limpeza e Novo Draft: O administrador pode, a qualquer momento, limpar um draft realizado através do comando na página "Draft de Elencos". Esta ação devolve todos os jogadores dos packs sorteados para a lista de Agentes Livres, permitindo que um novo draft seja gerado sem a necessidade de reimportar a lista de jogadores.'
        ]
    },
    {
        title: 'Artigo 8 “MODELOS DE TORNEIO”',
        content: [
            'A plataforma oferece diversos formatos de campeonatos para se adequar a diferentes estilos de competição. Cada formato possui uma estrutura e um conjunto de regras únicas:',
            '8.1 - Pontos Corridos: Formato de liga clássico. Todos os times se enfrentam em um ou dois turnos (ida e volta). A equipe que somar mais pontos ao final de todas as rodadas é declarada campeã. Ideal para competições longas que premiam a regularidade.',
            '8.2 - Mata-Mata: Competição de eliminação direta, também conhecida como "Copa". As equipes se enfrentam em confrontos únicos ou de ida e volta, e o perdedor é eliminado. O torneio avança por fases (oitavas, quartas, semis, final) até que reste apenas um campeão. Perfeito para torneios rápidos e emocionantes.',
            '8.3 - Grupos + Mata-Mata: Um formato híbrido que começa com uma fase de grupos. As equipes são divididas em grupos e jogam entre si. As melhores equipes de cada grupo, com base na classificação, avançam para a fase de mata-mata, que segue até a final.',
            '8.4 - Chaves Cruzadas: As equipes são divididas em dois grandes grupos (Chave A e Chave B). Durante a primeira fase, as equipes da Chave A enfrentam apenas as da Chave B. Os melhores classificados na tabela geral (considerando os confrontos cruzados) avançam para a fase de mata-mata.',
            '8.5 - Torneio Extra (Formato UEFA): Um formato complexo para 32 equipes, dividido em três fases. Na Fase 1, todas as equipes jogam 7 partidas contra adversários de potes diferentes. As 8 melhores avançam direto para as oitavas. As equipes da 9ª à 24ª posição disputam a Fase 2 (Playoffs), uma repescagem em mata-mata para definir as outras 8 vagas. A Fase 3 consiste no mata-mata tradicional (oitavas, quartas, semis e final) com os 16 classificados.'
        ]
    }
];

const finalNotes = [
    'NOTA: O desconhecimento destas regras não serve como “desculpa” para o seu cumprimento, uma vez que as mesmas encontram-se perfeitamente legíveis e ao dispor de todos. Estar informado é um dever de todos.',
    'Os administradores dos torneios / grupo, se reservam no direito de alterar as regras acima ou aplicar punições quando necessário.',
    'Ao se inscrever em qualquer um de nossos torneios ou entrar no grupo você automaticamente concorda com o regulamento acima.',
    'OBS: Caros games as regras acima visam apenas manter a organização da melhor forma para que a nossa diversão seja saudável e não haja estresses. Ninguém é obrigado a participar, porem caso desejamos participar vamos tentar cumprir.'
]

export default function RegulamentoPage() {
    return (
        <div className="flex min-h-screen w-full flex-col bg-muted/40">
            <header className="sticky top-0 z-30 flex h-14 items-center gap-4 border-b bg-background px-4 sm:static sm:h-auto sm:border-0 sm:bg-transparent sm:px-6">
                <div className="flex items-center gap-2">
                    <Link href="/" className="text-muted-foreground hover:text-foreground">
                        <Home className="h-5 w-5" />
                    </Link>
                    <ChevronRight className="h-5 w-5 text-muted-foreground" />
                    <span className="font-semibold text-foreground">Regulamento</span>
                </div>
                 <div className="ml-auto flex items-center gap-2">
                    <HeaderProfileMenu />
                </div>
            </header>
            <main className="flex-1 p-4 sm:p-6 md:p-8">
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                           <Gavel/> Regulamento Geral da Liga
                        </CardTitle>
                        <CardDescription>
                            As regras e diretrizes que governam todas as competições e interações dentro da liga.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Accordion type="single" collapsible className="w-full">
                            {rules.map((rule, index) => (
                                <AccordionItem key={index} value={`item-${index}`}>
                                    <AccordionTrigger className="text-lg font-semibold">{rule.title}</AccordionTrigger>
                                    <AccordionContent className="space-y-2 text-muted-foreground">
                                        {rule.content.map((paragraph, pIndex) => (
                                            <p key={pIndex}>{paragraph.replace(/^\s*\*/, '')}</p>
                                        ))}
                                    </AccordionContent>
                                </AccordionItem>
                            ))}
                        </Accordion>
                        <Separator className="my-6" />
                        <div className="space-y-4 text-sm text-muted-foreground">
                            <h3 className="text-lg font-semibold text-foreground">Notas Finais</h3>
                            {finalNotes.map((note, index) => (
                                <p key={index}>{note}</p>
                            ))}
                            <div className="pt-4 font-semibold text-foreground">
                                <p>ADMINISTRADORES</p>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </main>
        </div>
    );
}
