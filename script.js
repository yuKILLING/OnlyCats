const filePath = "./cats.csv";

function readCSV(text) {
  var lines = text.trim().split(/\r?\n/);
  var separator = ",";

  if (lines[0].indexOf(";") !== -1) {
    separator = ";";
  }

  var rows = [];

  for (var i = 0; i < lines.length; i++) {
    var cells = lines[i].split(separator);

    for (var j = 0; j < cells.length; j++) {
      cells[j] = cells[j].trim();
      cells[j] = cells[j].replace(/^"|"$/g, "");
    }

    rows.push(cells);
  }

  return rows;
}

function toNumber(value) {
  if (!value) {
    return 0;
  }

  value = value.replace(",", ".");
  return Number(value) || 0;
}

function formatNumber(value) {
  return Math.round(value).toLocaleString("ru-RU");
}

function getMonth(date) {
  var parts = date.split(/[.\/-]/);

  if (parts.length > 1) {
    return Number(parts[1]);
  }

  return 0;
}

function getMinutes(time) {
  var parts = time.split(":");

  var hours = Number(parts[0]) || 0;
  var minutes = Number(parts[1]) || 0;
  var seconds = Number(parts[2]) || 0;

  return hours * 60 + minutes + seconds / 60;
}

function calculateData(rows) {
  var headers = rows[0];
  var dateColumn = headers.indexOf("Дата");
  var quantityColumn = headers.indexOf("Количество");
  var defectColumn = headers.indexOf("Брак");
  var partColumn = headers.indexOf("Деталь");
  var kindColumn = headers.indexOf("Вид котика");
  var teamColumn = headers.indexOf("Бригада");
  var startColumn = headers.indexOf("Время начала операции");
  var endColumn = headers.indexOf("Время окончания операции1");

  var data = {
    total: 0,
    defects: 0,
    months: [],
    parts: {},
    teams: {},
  };

  for (var month = 0; month < 12; month++) {
    data.months[month] = 0;
  }

  for (var i = 1; i < rows.length; i++) {
    var row = rows[i];

    if (row.length === 0) {
      continue;
    }

    var quantity = toNumber(row[quantityColumn]);
    var defects = toNumber(row[defectColumn]);
    var part = row[partColumn] || "Без названия";
    var kind = (row[kindColumn] || "").toLowerCase();
    var team = row[teamColumn] || "Без названия";
    var monthNumber = getMonth(row[dateColumn] || "");

    var startTime = getMinutes(row[startColumn] || "0:0:0");
    var endTime = getMinutes(row[endColumn] || "0:0:0");
    var workMinutes = endTime - startTime;

    if (workMinutes < 0) {
      workMinutes = 0;
    }

    data.total = data.total + quantity;
    data.defects = data.defects + defects;

    if (monthNumber >= 1 && monthNumber <= 12) {
      data.months[monthNumber - 1] = data.months[monthNumber - 1] + quantity;
    }

    if (!data.parts[part]) {
      data.parts[part] = {
        total: 0,
        kinds: {},
      };
    }

    data.parts[part].total = data.parts[part].total + quantity;

    if (!data.parts[part].kinds[kind]) {
      data.parts[part].kinds[kind] = 0;
    }

    data.parts[part].kinds[kind] = data.parts[part].kinds[kind] + quantity;

    if (!data.teams[team]) {
      data.teams[team] = {
        total: 0,
        defects: 0,
        minutes: 0,
      };
    }

    data.teams[team].total = data.teams[team].total + quantity;
    data.teams[team].defects = data.teams[team].defects + defects;
    data.teams[team].minutes = data.teams[team].minutes + workMinutes;
  }

  return data;
}

function showNumbers(data) {
  var goodProducts = data.total - data.defects;
  var defectPercent = 0;

  if (data.total > 0) {
    defectPercent = (data.defects / data.total) * 100;
  }

  document.getElementById("numbers").innerHTML =
    '<div class="number-card"><span>Произведено</span><b>' +
    formatNumber(data.total) +
    "</b></div>" +
    '<div class="number-card"><span>Годных изделий</span><b>' +
    formatNumber(goodProducts) +
    "</b></div>" +
    '<div class="number-card"><span>Брак</span><b>' +
    formatNumber(data.defects) +
    "</b></div>" +
    '<div class="number-card"><span>Брак, %</span><b>' +
    defectPercent.toFixed(2) +
    "%</b></div>";
}

function showMonthChart(months) {
  var monthNames = [
    "Янв", "Фев", "Мар", "Апр", "Май", "Июн",
    "Июл", "Авг", "Сен", "Окт", "Ноя", "Дек"
  ];

  var maxValue = 1;

  for (var i = 0; i < months.length; i++) {
    if (months[i] > maxValue) {
      maxValue = months[i];
    }
  }

  var linePoints = "";
  var labels = "";

  for (var i = 0; i < 12; i++) {
    var x = 35 + i * 57;
    var y = 140 - (months[i] / maxValue) * 100;

    linePoints += x + "," + y + " ";

    labels +=
      '<text x="' + x + '" y="165" text-anchor="middle">' +
      monthNames[i] +
      "</text>";
  }

  var areaPoints = "35,140 " + linePoints + " 662,140";

  document.getElementById("month-chart").innerHTML =
    '<svg viewBox="0 0 700 180" role="img" aria-label="Выпуск по месяцам">' +
      '<polygon points="' + areaPoints + '" fill="#cbd8f2" />' +
      '<polyline points="' + linePoints + '" ' +
        'fill="none" stroke="#5878b8" stroke-width="3" />' +
      labels +
    "</svg>";
}

function showParts(data) {
  var selectedKind = document.getElementById("kind-select").value;
  var html = "";

  for (var partName in data.parts) {
    var part = data.parts[partName];
    var quantity = 0;

    if (selectedKind === "all") {
      quantity = part.total;
    } else if (part.kinds[selectedKind]) {
      quantity = part.kinds[selectedKind];
    }

    if (quantity > 0) {
      html +=
        '<div class="part-row">' +
        "<span>" +
        partName +
        "</span>" +
        "<b>" +
        formatNumber(quantity) +
        "</b>" +
        "</div>";
    }
  }

  document.getElementById("parts-list").innerHTML = html;
}

function showTeams(data) {
  var maxValue = 1;

  for (var teamName in data.teams) {
    var team = data.teams[teamName];
    var goodProducts = team.total - team.defects;
    var hours = team.minutes / 60;
    var speed = 0;

    if (hours > 0) {
      speed = goodProducts / hours;
    }

    if (speed > maxValue) {
      maxValue = speed;
    }
  }

  var html = "";

  for (var teamName in data.teams) {
    var team = data.teams[teamName];
    var goodProducts = team.total - team.defects;
    var hours = team.minutes / 60;
    var speed = 0;
    var defectPercent = 0;

    if (hours > 0) {
      speed = goodProducts / hours;
    }

    if (team.total > 0) {
      defectPercent = (team.defects / team.total) * 100;
    }

    var barWidth = (speed / maxValue) * 100;

    html +=
      '<div class="team-row">' +
      '<div class="team-title">' +
      "<b>" +
      teamName +
      "</b>" +
      "<span>" +
      speed.toFixed(2) +
      " шт./ч · брак " +
      defectPercent.toFixed(2) +
      "%" +
      "</span>" +
      "</div>" +
      '<div class="progress">' +
      '<div style="width: ' +
      barWidth +
      '%"></div>' +
      "</div>" +
      "</div>";
  }

  document.getElementById("team-list").innerHTML = html;
}

fetch(filePath)
  .then(function (response) {
    if (!response.ok) {
      throw new Error("Не удалось загрузить cats.csv");
    }

    return response.text();
  })
  .then(function (text) {
    var rows = readCSV(text);
    var data = calculateData(rows);

    showNumbers(data);
    showMonthChart(data.months);
    showParts(data);
    showTeams(data);

    document
      .getElementById("kind-select")
      .addEventListener("change", function () {
        showParts(data);
      });
  })
  .catch(function (error) {
    document.getElementById("month-chart").textContent =
      "Ошибка загрузки CSV-файла.";

    console.log(error);
  });
