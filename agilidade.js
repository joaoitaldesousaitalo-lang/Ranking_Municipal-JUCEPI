
// ==========================================
// RANKING DE AGILIDADE DOS MUNICÍPIOS
// JUCEPI - 2026
// ==========================================

let baseDados = null;
let graficoAcumulado = null;
let graficosHistoricos = [];

const mesesCompletos = [
    "Janeiro",
    "Fevereiro",
    "Março",
    "Abril",
    "Maio",
    "Junho",
    "Julho",
    "Agosto",
    "Setembro",
    "Outubro",
    "Novembro"
];

const cores = {
    azul: "#034EA2",
    azulSecundario: "#0757A8",
    verde: "#16834B",
    vermelho: "#C43838",
    cinza: "#64748B",
    grade: "#E5EAF0"
};

// ==========================================
// INICIALIZAÇÃO
// ==========================================

document.addEventListener("DOMContentLoaded", iniciarPainel);

async function iniciarPainel() {

    try {

        const resposta = await fetch("dados/agilidade.json");

        if (!resposta.ok) {
            throw new Error("Não foi possível carregar o arquivo JSON.");
        }

        baseDados = await resposta.json();

        if (!Array.isArray(baseDados.municipios) ||
            baseDados.municipios.length === 0) {

            throw new Error("A base de municípios está vazia ou inválida.");
        }

        preencherFiltroMunicipios();
        configurarEventos();
        atualizarPainel();

    } catch (erro) {

        console.error("Erro ao iniciar o painel:", erro);

        const status = document.getElementById("status-dados");

        status.textContent = "Erro ao carregar o Ranking de Agilidade: "
            + erro.message;

        status.classList.add("erro");

    }

}

// ==========================================
// FILTRO DE MUNICÍPIOS
// ==========================================

function preencherFiltroMunicipios() {

    const seletor = document.getElementById("filtro-municipio");

    seletor.innerHTML = `
        <option value="todos">
            Todos os municípios
        </option>
    `;

    const municipios = [...baseDados.municipios].sort(
        (a, b) => a.nome.localeCompare(b.nome, "pt-BR")
    );

    municipios.forEach(municipio => {

        const opcao = document.createElement("option");

        opcao.value = municipio.nome;
        opcao.textContent = municipio.nome;

        seletor.appendChild(opcao);

    });

}

// ==========================================
// EVENTOS DOS FILTROS
// ==========================================

function configurarEventos() {

    document.getElementById("filtro-ano")
        .addEventListener("change", atualizarPainel);

    document.getElementById("filtro-mes")
        .addEventListener("change", atualizarPainel);

    document.getElementById("filtro-municipio")
        .addEventListener("change", atualizarPainel);

    document.getElementById("limpar-filtros")
        .addEventListener("click", () => {

            document.getElementById("filtro-ano").value = "2026";

            document.getElementById("filtro-mes").value = "10";

            document.getElementById("filtro-municipio").value = "todos";

            atualizarPainel();

        });

}

// ==========================================
// ATUALIZAÇÃO DO PAINEL
// ==========================================

function atualizarPainel() {

    if (!baseDados) return;

    const mes = Number(
        document.getElementById("filtro-mes").value
    );

    const municipioSelecionado =
        document.getElementById("filtro-municipio").value;

    let municipios = baseDados.municipios.map(municipio => {

        const atual = municipio.historico[mes];

        const anterior = municipio.historico[mes - 1];

        const primeiraPosicao = municipio.historico[0];

        return {

            nome: municipio.nome,

            historico: municipio.historico.slice(0, mes + 1),

            anterior: anterior,

            atual: atual,

            evolucaoMensal: anterior - atual,

            evolucaoAcumulada: primeiraPosicao - atual

        };

    });

    if (municipioSelecionado !== "todos") {

        municipios = municipios.filter(
            municipio => municipio.nome === municipioSelecionado
        );

    }

    municipios.sort(
        (a, b) => b.evolucaoMensal - a.evolucaoMensal
    );

    atualizarIndicadores(municipios);

    atualizarTabela(municipios);

    atualizarGraficoAcumulado(municipios, mes);

    atualizarHistorico(municipios, mes);

    atualizarPeriodo(mes);

    const status = document.getElementById("status-dados");

    status.classList.remove("erro");

    if (typeof Chart === "undefined") {

        status.textContent =
            "Dados carregados, mas a biblioteca de gráficos não foi disponibilizada.";

        status.classList.add("erro");

    } else {

        status.textContent =
            `${municipios.length} município(s) exibido(s) — ` +
            `${mesesCompletos[mes]} de 2026.`;

    }

}

// ==========================================
// FUNÇÕES AUXILIARES
// ==========================================

function preencherTexto(id, valor) {

    const elemento = document.getElementById(id);

    if (elemento) {
        elemento.textContent = valor;
    }

}

function calcularMediana(valores) {

    if (valores.length === 0) return 0;

    const ordenados = [...valores].sort((a, b) => a - b);

    const meio = Math.floor(ordenados.length / 2);

    if (ordenados.length % 2 === 0) {

        return (
            ordenados[meio - 1] +
            ordenados[meio]
        ) / 2;

    }

    return ordenados[meio];

}

function formatarEvolucao(valor) {

    const numero = valor.toLocaleString("pt-BR", {
        maximumFractionDigits: 1
    });

    if (valor > 0) return `↑ +${numero}`;

    if (valor < 0) return `↓ ${numero}`;

    return "— 0";

}

function classeEvolucao(valor) {

    if (valor > 0) return "positivo";

    if (valor < 0) return "negativo";

    return "neutro";

}

function formatarPercentual(valor) {

    return valor.toLocaleString("pt-BR", {

        minimumFractionDigits: 1,

        maximumFractionDigits: 1

    }) + "%";

}

function atualizarValorColorido(id, valor) {

    const elemento = document.getElementById(id);

    elemento.textContent = formatarEvolucao(valor);

    elemento.classList.remove(
        "positivo",
        "negativo",
        "neutro"
    );

    elemento.classList.add(classeEvolucao(valor));

}

// ==========================================
// INDICADORES DE DESEMPENHO
// ==========================================

function atualizarIndicadores(municipios) {

    const total = municipios.length;

    if (total === 0) return;

    const melhorPosicao = [...municipios].sort(
        (a, b) => a.atual - b.atual
    )[0];

    const melhoraram = municipios.filter(
        m => m.evolucaoMensal > 0
    ).length;

    const pioraram = municipios.filter(
        m => m.evolucaoMensal < 0
    ).length;

    const estaveis = municipios.filter(
        m => m.evolucaoMensal === 0
    ).length;

    const medianaMensal = calcularMediana(
        municipios.map(m => m.evolucaoMensal)
    );

    const medianaAcumulada = calcularMediana(
        municipios.map(m => m.evolucaoAcumulada)
    );

    const maiorEvolucao = municipios.find(
        m => m.evolucaoMensal > 0
    );

    const maiorQueda = [...municipios]
        .reverse()
        .find(m => m.evolucaoMensal < 0);

    preencherTexto("total-municipios", total);

    preencherTexto(
        "melhor-posicao",
        `${melhorPosicao.atual}º`
    );

    preencherTexto(
        "melhor-municipio",
        melhorPosicao.nome
    );

    atualizarValorColorido(
        "mediana-mensal",
        medianaMensal
    );

    atualizarValorColorido(
        "mediana-acumulada",
        medianaAcumulada
    );

    preencherTexto(
        "percentual-melhoraram",
        formatarPercentual(melhoraram / total * 100)
    );

    preencherTexto(
        "quantidade-melhoraram",
        `${melhoraram} de ${total} municípios`
    );

    preencherTexto(
        "percentual-pioraram",
        formatarPercentual(pioraram / total * 100)
    );

    preencherTexto(
        "quantidade-pioraram",
        `${pioraram} de ${total} municípios`
    );

    atualizarValorColorido(
        "maior-evolucao",
        maiorEvolucao ? maiorEvolucao.evolucaoMensal : 0
    );

    preencherTexto(
        "municipio-evolucao",
        maiorEvolucao ? maiorEvolucao.nome : "Sem melhorias"
    );

    atualizarValorColorido(
        "maior-queda",
        maiorQueda ? maiorQueda.evolucaoMensal : 0
    );

    preencherTexto(
        "municipio-queda",
        maiorQueda ? maiorQueda.nome : "Sem quedas"
    );

    preencherTexto(
        "municipios-estaveis",

        `Municípios estáveis: ${estaveis} de ${total} ` +
        `(${formatarPercentual(estaveis / total * 100)})`
    );

}

// ==========================================
// TABELA DE EVOLUÇÃO MENSAL
// ==========================================

function atualizarTabela(municipios) {

    const tabela = document.getElementById("tabela-agilidade");

    tabela.innerHTML = "";

    municipios.forEach((municipio, indice) => {

        const linha = document.createElement("tr");

        const classe = classeEvolucao(
            municipio.evolucaoMensal
        );

        linha.innerHTML = `

            <td>${indice + 1}º</td>

            <td class="nome-municipio"></td>

            <td>${municipio.anterior}º</td>

            <td>${municipio.atual}º</td>

            <td>

                <span class="badge-evolucao ${classe}">

                    ${formatarEvolucao(municipio.evolucaoMensal)}

                </span>

            </td>

        `;

        linha.querySelector(".nome-municipio").textContent =
            municipio.nome;

        tabela.appendChild(linha);

    });

}

// ==========================================
// GRÁFICO DE EVOLUÇÃO ACUMULADA
// ==========================================

function atualizarGraficoAcumulado(municipios, mes) {

    if (typeof Chart === "undefined") return;

    if (graficoAcumulado) {

        graficoAcumulado.destroy();

    }

    const ordenados = [...municipios].sort(
        (a, b) => b.evolucaoAcumulada - a.evolucaoAcumulada
    );

    const canvas = document.getElementById("grafico-acumulado");

    graficoAcumulado = new Chart(canvas, {

        type: "bar",

        data: {

            labels: ordenados.map(m => m.nome),

            datasets: [{

                label: "Posições conquistadas",

                data: ordenados.map(m => m.evolucaoAcumulada),

                backgroundColor: ordenados.map(m => {

                    if (m.evolucaoAcumulada > 0) {
                        return cores.verde;
                    }

                    if (m.evolucaoAcumulada < 0) {
                        return cores.vermelho;
                    }

                    return cores.cinza;

                }),

                borderRadius: 4,

                maxBarThickness: 20

            }]

        },

        options: {

            indexAxis: "y",

            responsive: true,

            maintainAspectRatio: false,

            animation: {
                duration: 400
            },

            plugins: {

                legend: {
                    display: false
                },

                tooltip: {

                    callbacks: {

                        label: contexto => {

                            const municipio =
                                ordenados[contexto.dataIndex];

                            return [

                                `Evolução: ${formatarEvolucao(contexto.raw)}`,

                                `Janeiro: ${municipio.historico[0]}º`,

                                `${mesesCompletos[mes]}: ${municipio.atual}º`

                            ];

                        }

                    }

                }

            },

            scales: {

                x: {

                    beginAtZero: true,

                    grid: {
                        color: cores.grade
                    },

                    ticks: {
                        color: cores.cinza,
                        precision: 0,
                        font: { size: 10 }
                    },

                    title: {
                        display: true,
                        text: "Posições ganhas ou perdidas"
                    }

                },

                y: {

                    grid: {
                        display: false
                    },

                    ticks: {

                        color: "#263746",

                        font: {
                            size: 10
                        },

                        autoSkip: false

                    }

                }

            }

        }

    });

}

// ==========================================
// HISTÓRICO INDIVIDUAL DOS MUNICÍPIOS
// ==========================================

function atualizarHistorico(municipios, mes) {

    graficosHistoricos.forEach(grafico => {
        grafico.destroy();
    });

    graficosHistoricos = [];

    const container = document.getElementById(
        "historico-municipios"
    );

    container.innerHTML = "";

    municipios.forEach((municipio, indice) => {

        const cartao = document.createElement("article");

        cartao.className = "cartao-historico";

        const identificador = `grafico-historico-${indice}`;

        const classe = classeEvolucao(
            municipio.evolucaoMensal
        );

        const mesesHTML = municipio.historico.map(
            (posicao, i) => `

                <div class="mes-historico">

                    <span>${baseDados.meses[i]}</span>

                    <strong>${posicao}º</strong>

                </div>

            `
        ).join("");

        cartao.innerHTML = `

            <div class="cabecalho-historico">

                <h3 class="titulo-municipio"></h3>

                <span class="posicao-historico">

                    ${baseDados.meses[mes]}: ${municipio.atual}º

                </span>

            </div>

            <div class="grafico-historico">

                <canvas id="${identificador}"></canvas>

            </div>

            <div class="meses-historico">

                ${mesesHTML}

            </div>

            <div class="comparacao-historico">

                <div class="comparacao-item">

                    <span>${mesesCompletos[mes - 1]}</span>

                    <strong>${municipio.anterior}º</strong>

                </div>

                <span class="seta-comparacao">→</span>

                <div class="comparacao-item">

                    <span>${mesesCompletos[mes]}</span>

                    <strong>${municipio.atual}º</strong>

                </div>

                <span class="badge-evolucao ${classe}">

                    ${formatarEvolucao(municipio.evolucaoMensal)}

                </span>

            </div>

        `;

        cartao.querySelector(".titulo-municipio").textContent =
            `${indice + 1}º · ${municipio.nome}`;

        container.appendChild(cartao);

        if (typeof Chart !== "undefined") {

            criarGraficoHistorico(
                identificador,
                municipio,
                mes
            );

        }

    });

}

// ==========================================
// GRÁFICOS DE LINHA
// ==========================================

function criarGraficoHistorico(id, municipio, mes) {

    const canvas = document.getElementById(id);

    canvas.setAttribute("role", "img");

    canvas.setAttribute(
        "aria-label",
        `Histórico de posições de ${municipio.nome}`
    );

    const grafico = new Chart(canvas, {

        type: "line",

        data: {

            labels: baseDados.meses.slice(0, mes + 1),

            datasets: [{

                label: "Posição no ranking",

                data: municipio.historico,

                borderColor: cores.azulSecundario,

                backgroundColor: "rgba(7, 87, 168, 0.08)",

                pointBackgroundColor: cores.azulSecundario,

                pointBorderColor: "#FFFFFF",

                pointBorderWidth: 1,

                pointRadius: 3,

                pointHoverRadius: 5,

                borderWidth: 2,

                tension: 0.25,

                fill: true

            }]

        },

        options: {

            responsive: true,

            maintainAspectRatio: false,

            animation: {
                duration: 400
            },

            plugins: {

                legend: {
                    display: false
                },

                tooltip: {

                    callbacks: {

                        label: contexto =>
                            `Posição: ${contexto.raw}º`

                    }

                }

            },

            scales: {

                x: {

                    grid: {
                        display: false
                    },

                    ticks: {

                        color: cores.cinza,

                        font: {
                            size: 9
                        },

                        maxRotation: 0,

                        autoSkip: true

                    }

                },

                y: {

                    reverse: true,

                    min: 1,

                    max: 224,

                    grid: {
                        color: cores.grade
                    },

                    ticks: {

                        color: cores.cinza,

                        maxTicksLimit: 5,

                        precision: 0,

                        font: {
                            size: 9
                        },

                        callback: valor => `${valor}º`

                    }

                }

            }

        }

    });

    graficosHistoricos.push(grafico);

}

// ==========================================
// ATUALIZAÇÃO DO PERÍODO
// ==========================================

function atualizarPeriodo(mes) {

    preencherTexto(

        "periodo-comparacao",

        `Comparação entre ${mesesCompletos[mes - 1].toLowerCase()} ` +
        `e ${mesesCompletos[mes].toLowerCase()} de 2026`

    );

    const periodo = document.querySelector(".periodo-atual");

    if (periodo) {

        periodo.textContent =
            `${mesesCompletos[mes].toUpperCase()} / 2026`;

    }

    const periodoRodape = document.querySelector(
        ".rodape-conteudo > div:last-child p:nth-child(2)"
    );

    if (periodoRodape) {

        periodoRodape.textContent =
            `${mesesCompletos[mes]} / 2026`;

    }

}
