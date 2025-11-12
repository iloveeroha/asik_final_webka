$(document).ready(function () {

  $('a[href^="#"]').on('click', function(e) {
    e.preventDefault();
    const href = $(this).attr('href');
    const $target = $(href);
    if (!$target.length) return;

    const headerHeight = $('.header').outerHeight() || 0;
    const targetTop = Math.max(0, Math.floor($target.offset().top - headerHeight));

    window.scrollTo({ top: targetTop, behavior: 'smooth' });
    $('.nav-links').removeClass('active');
    $('.menu-toggle').text('☰').removeClass('active');
    $('body').removeClass('menu-open');
  });

  $(".menu-toggle").on("click", function(){
    $(".nav-links").toggleClass("active");
    $("body").toggleClass("menu-open");
    $(this).toggleClass("active").text(function (_, t) {
      return t === "☰" ? "✖" : "☰";
    });
  });

  $(window).on("scroll", function(){
    if ($(this).scrollTop() > 50) $(".header").addClass("scrolled");
    else $(".header").removeClass("scrolled");
  });

  function revealSections(){
    $(".section").each(function(){
      let top = $(this).offset().top;
      if ($(window).scrollTop() + $(window).height() - 100 > top) {
        $(this).addClass("visible");
      }
    });
  }
  $(window).on("scroll resize", revealSections);
  revealSections();

  const savedTheme = localStorage.getItem('truegym_theme') || 'dark';
  if (savedTheme === 'light') {
    $('body').addClass('light-mode');
    $('#themeToggle').text('☀️');
  }

  $('#themeToggle').on('click', function() {
    $('body').toggleClass('light-mode');
    const currentTheme = $('body').hasClass('light-mode') ? 'light' : 'dark';
    localStorage.setItem('truegym_theme', currentTheme);
    $(this).text(currentTheme === 'light' ? '☀️' : '🌙');
  });

if ($('#weatherWidget').length) {
  const apiKey = '2c4c74c0e802ba0c2d63e2e02c00bd31';
  const city = 'Astana';
  const openWeatherUrl = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(city)}&appid=${apiKey}&units=metric&lang=en`;

  function showWidgetMessage(title, subtitle = '') {
    $('#weatherWidget').html(`
      <div class="weather-error">
        <p style="font-weight:700;">${title}</p>
        <p style="opacity:0.8;">${subtitle}</p>
      </div>
    `);
  }

  showWidgetMessage('Loading weather…', 'Trying OpenWeather API');
  console.log('[weather] Attempting OpenWeather:', openWeatherUrl);

  fetch(openWeatherUrl, { cache: "no-store" })
    .then(res => {
      console.log('[weather] OpenWeather response status:', res.status);
      if (!res.ok) {
        return res.text().then(text => {
          console.warn('[weather] OpenWeather non-ok response:', res.status, text);
          throw new Error(`OpenWeather error ${res.status}`);
        });
      }
      return res.json();
    })
    .then(data => {
      try {
        if (!data || !data.main) throw new Error('Invalid OpenWeather payload');
        const temp = Math.round(data.main.temp);
        const description = data.weather && data.weather[0] && data.weather[0].description
          ? data.weather[0].description
          : 'N/A';
        const icon = data.weather && data.weather[0] && data.weather[0].icon
          ? data.weather[0].icon
          : '';
        const humidity = data.main.humidity ?? 'N/A';
        const wind = data.wind && data.wind.speed ? data.wind.speed : 'N/A';

        $('#weatherWidget').html(`
          <div class="weather-data">
            ${icon ? `<img src="https://openweathermap.org/img/wn/${icon}@4x.png" alt="Weather icon">` : ''}
            <h3>${temp}°C</h3>
            <p>${description.charAt(0).toUpperCase() + description.slice(1)}</p>
            <p>💧 Humidity: ${humidity}% &nbsp;|&nbsp; 💨 ${wind} m/s</p>
          </div>
        `);
        console.log('[weather] OpenWeather success', data);
      } catch (err) {
        console.error('[weather] OpenWeather parse error', err);
        throw err;
      }
    })
    .catch(openErr => {
      console.warn('[weather] OpenWeather failed:', openErr);
      showWidgetMessage('OpenWeather failed — trying fallback', String(openErr));
      const geocodeUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1`;
      console.log('[weather] Attempting Open-Meteo geocoding:', geocodeUrl);

      fetch(geocodeUrl)
        .then(r => {
          if (!r.ok) throw new Error('Geocoding failed');
          return r.json();
        })
        .then(geo => {
          if (!geo || !geo.results || !geo.results[0]) throw new Error('No geocoding results');
          const loc = geo.results[0];
          const lat = loc.latitude;
          const lon = loc.longitude;
          console.log('[weather] Geocoding result:', loc);
          const meteoUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true&timezone=auto`;
          console.log('[weather] Attempting Open-Meteo weather:', meteoUrl);
          return fetch(meteoUrl).then(r => {
            if (!r.ok) throw new Error('Open-Meteo weather fetch failed');
            return r.json();
          });
        })
        .then(mData => {
          if (!mData || !mData.current_weather) throw new Error('Invalid Open-Meteo payload');
          const cur = mData.current_weather;
          const temp = Math.round(cur.temperature);
          const wind = cur.windspeed;
          const code = cur.weathercode;
          const desc = weatherCodeToText(code);

          $('#weatherWidget').html(`
            <div class="weather-data">
              <h3>${temp}°C</h3>
              <p>${desc}</p>
              <p>💨 ${wind} m/s</p>
            </div>
          `);
          console.log('[weather] Open-Meteo success', mData);
        })
        .catch(mErr => {
          console.error('[weather] Open-Meteo failed:', mErr);
          showWidgetMessage('Unable to load weather data', 'Please check your connection or API key');
        });
    });

  function weatherCodeToText(code) {
    const map = {
      0: 'Clear sky',
      1: 'Mainly clear',
      2: 'Partly cloudy',
      3: 'Overcast',
      45: 'Fog',
      48: 'Depositing rime fog',
      51: 'Light drizzle',
      53: 'Moderate drizzle',
      55: 'Dense drizzle',
      61: 'Slight rain',
      63: 'Moderate rain',
      65: 'Heavy rain',
      71: 'Slight snow',
      73: 'Moderate snow',
      75: 'Heavy snow',
      80: 'Rain showers',
      95: 'Thunderstorm'
    };
    return map[code] || 'Weather';
  }
}

  $("#consultForm").on("submit", function (e){
    e.preventDefault();
    const name = $("#name").val().trim();
    const phone = $("#phone").val().trim();
    const email = $("#email").val().trim();
    const message = $("#formMessage");

    if (!name || !phone || !email) {
      message.text("Please fill in all fields.").removeClass("success").addClass("error");
      return;
    }

    const forms = JSON.parse(localStorage.getItem("truegym_forms") || "[]");
    forms.push({
      name,
      phone,
      email,
      date: new Date().toLocaleString()
    });
    localStorage.setItem("truegym_forms", JSON.stringify(forms));

    message.text("Thank you! We will contact you soon.").removeClass("error").addClass("success");
    $("#consultForm")[0].reset();
  });

  let cart = JSON.parse(localStorage.getItem('truegym_cart')) || [];

  $(document).on('click', '.add-to-cart', function() {
    const plan = $(this).data('plan');
    const price = parseInt($(this).data('price'));

    const existing = cart.find(item => item.plan === plan);
    if (existing) {
      existing.quantity++;
    } else {
      cart.push({ plan, price, quantity: 1 });
    }

    localStorage.setItem('truegym_cart', JSON.stringify(cart));

    $(this).text('Added!').prop('disabled', true);
    setTimeout(() => {
      $(this).text('Select').prop('disabled', false);
    }, 1500);
  });

  const blogPosts = {
    1: {
      title: '10 Essential Exercises for Beginners',
      content: `
        <p>Starting your fitness journey can be overwhelming. Here are 10 fundamental exercises that every beginner should master:</p>
        <ol>
          <li><strong>Squats:</strong> Build leg strength and improve mobility</li>
          <li><strong>Push-ups:</strong> Develop upper body and core strength</li>
          <li><strong>Planks:</strong> Core stability and endurance</li>
          <li><strong>Lunges:</strong> Leg strength and balance</li>
          <li><strong>Dumbbell Rows:</strong> Back and arm development</li>
          <li><strong>Deadlifts:</strong> Full body power movement</li>
          <li><strong>Shoulder Press:</strong> Upper body strength</li>
          <li><strong>Bicycle Crunches:</strong> Core definition</li>
          <li><strong>Mountain Climbers:</strong> Cardio and core</li>
          <li><strong>Burpees:</strong> Full body conditioning</li>
        </ol>
        <p>Start light, focus on form, and increase intensity as you progress.</p>
      `
    },
    2: {
      title: 'Protein: How Much Do You Really Need?',
      content: `
        <p>Protein is essential for muscle growth and recovery, but how much do you actually need?</p>
        <ul>
          <li><strong>Average adult:</strong> 0.8g per kg of body weight</li>
          <li><strong>Active individuals:</strong> 1.2–1.6g per kg</li>
          <li><strong>Athletes:</strong> 1.6–2.2g per kg</li>
        </ul>
        <p>Distribute protein evenly across meals for best results.</p>
      `
    },
    3: {
      title: 'The Importance of Rest Days',
      content: `
        <p>Rest days are essential for recovery and growth. They prevent overtraining and reduce injury risk.</p>
        <ul>
          <li>Allow muscle repair and growth</li>
          <li>Improve long-term performance</li>
          <li>Maintain motivation</li>
        </ul>
        <p>Schedule at least one rest day per week for optimal results.</p>
      `
    }
  };

  $(document).on('click', '.read-more', function() {
    const postId = $(this).data('post');
    const post = blogPosts[postId];

    $('#blogModalTitle').text(post.title);
    $('#blogModalBody').html(post.content);

    const blogModal = new bootstrap.Modal(document.getElementById('blogModal'));
    blogModal.show();
  });

$(document).on("click", ".book-btn", function () {
  const trainerName = $(this).data("trainer");
  $("#bookTrainer").val(trainerName);

  const modal = new bootstrap.Modal($("#bookingModal"));
  modal.show();
});

$("#bookingForm").on("submit", function (e) {
  e.preventDefault();

  const trainer = $("#bookTrainer").val().trim();
  const name = $("#bookName").val().trim();
  const phone = $("#bookPhone").val().trim();
  const date = $("#bookDate").val().trim();
  const time = $("#bookTime").val().trim();
  const message = $("#bookingMessage");

  if (!trainer || !name || !phone || !date || !time) {
    message.text("Please fill in all fields.").css("color", "red");
    return;
  }

  const bookings = JSON.parse(localStorage.getItem("truegym_bookings") || "[]");
  bookings.push({
    trainer,
    name,
    phone,
    date,
    time,
    createdAt: new Date().toLocaleString()
  });
  localStorage.setItem("truegym_bookings", JSON.stringify(bookings));

  message.text("✅ Booking confirmed! We’ll contact you soon.").css("color", "limegreen");

  setTimeout(() => {
    $("#bookingForm")[0].reset();
    const modalEl = document.getElementById("bookingModal");
    const modal = bootstrap.Modal.getInstance(modalEl);
    modal.hide();
    message.text("");
  }, 2000);
});

      const products = [
        { name: "Dumbbell Set", category: "equipment", price: 15000, img: "img8.jpg" },
        { name: "Yoga Mat", category: "equipment", price: 8000, img: "img9.jpg" },
        { name: "Protein Powder", category: "supplements", price: 12000, img: "img10.jpg" },
        { name: "Shaker Bottle", category: "accessories", price: 3500, img: "img11.jpg" },
        { name: "Gym Gloves", category: "apparel", price: 4000, img: "img12.jpg" },
        { name: "Resistance Bands", category: "equipment", price: 7000, img: "img13.jpg" },
      ];

      function displayProducts(category = "all") {
        const container = document.getElementById("productsContainer");
        container.innerHTML = "";

        const filtered =
          category === "all"
            ? products
            : products.filter((p) => p.category === category);

        filtered.forEach((p) => {
          const card = document.createElement("div");
          card.className = "col-md-4 col-lg-3";
          card.innerHTML = `
            <div class="card h-100 shadow-lg">
              <img src="${p.img}" class="card-img-top" alt="${p.name}">
              <div class="card-body">
                <h5 class="card-title">${p.name}</h5>
                <p class="card-text fw-bold">${p.price.toLocaleString()} ₸</p>
                <button class="btn btn-dark add-to-cart" data-name="${p.name}" data-price="${p.price}">Add to cart</button>
              </div>
            </div>
          `;
          container.appendChild(card);
        });
      }

      document.getElementById("categoryFilter").addEventListener("change", (e) => {
        displayProducts(e.target.value);
      });

     let shopCart = JSON.parse(localStorage.getItem("truegym_shop_cart") || "[]");

      document.addEventListener("click", (e) => {
        if (e.target.classList.contains("add-to-cart")) {
          const name = e.target.dataset.name;
          const price = parseInt(e.target.dataset.price);

          const existing = cart.find((i) => i.name === name);
          if (existing) existing.quantity++;
          else cart.push({ name, price, quantity: 1 });

          localStorage.setItem("truegym_shop_cart", JSON.stringify(cart));

          e.target.textContent = "Added!";
          e.target.disabled = true;
          setTimeout(() => {
            e.target.textContent = "Add to cart";
            e.target.disabled = false;
          }, 1000);
        }
      });

      displayProducts();

      $(document).ready(function () {
  const savedTheme = localStorage.getItem('truegym_theme') || 'dark';
  if (savedTheme === 'light') {
    $('body').addClass('light-mode');
    $('#themeToggle').text('☀️');
  }

  $('#themeToggle').on('click', function () {
    $('body').toggleClass('light-mode');
    const theme = $('body').hasClass('light-mode') ? 'light' : 'dark';
    localStorage.setItem('truegym_theme', theme);
    $(this).text(theme === 'light' ? '☀️' : '🌙');
  });

  const products = [
    { id: 1, name: "Dumbbell Set", category: "equipment", price: 15000, img: "img8.jpg" },
    { id: 2, name: "Yoga Mat", category: "equipment", price: 8000, img: "img9.jpg" },
    { id: 3, name: "Protein Powder", category: "supplements", price: 12000, img: "img10.jpg" },
    { id: 4, name: "Shaker Bottle", category: "accessories", price: 3500, img: "img11.jpg" },
    { id: 5, name: "Gym Gloves", category: "apparel", price: 4000, img: "img12.jpg" },
    { id: 6, name: "Resistance Bands", category: "equipment", price: 7000, img: "img13.jpg" }
  ];

  function displayProducts(category = 'all') {
    const container = $('#productsContainer');
    container.empty();

    const filtered = category === 'all' ? products : products.filter(p => p.category === category);

    filtered.forEach(p => {
      container.append(`
        <div class="col-md-4 col-lg-3">
          <div class="card h-100 shadow-sm">
            <img src="${p.img}" class="card-img-top" alt="${p.name}">
            <div class="card-body">
              <h5 class="card-title">${p.name}</h5>
              <p class="card-text fw-bold">${p.price.toLocaleString()} ₸</p>
              <button class="btn btn-dark add-to-cart" data-id="${p.id}">Add to Cart</button>
            </div>
          </div>
        </div>
      `);
    });
  }

  displayProducts();

  $('#categoryFilter').on('change', function () {
    displayProducts($(this).val());
  });

  let cart = JSON.parse(localStorage.getItem('truegym_shop_cart') || '[]');

  $(document).on('click', '.add-to-cart', function () {
    const id = $(this).data('id');
    const product = products.find(p => p.id === id);

    if (!product) return;

    const existing = cart.find(item => item.id === id);
    if (existing) {
      existing.quantity++;
    } else {
      cart.push({ ...product, quantity: 1 });
    }

    localStorage.setItem('truegym_shop_cart', JSON.stringify(cart));

    $(this).text('Added!').prop('disabled', true);
    setTimeout(() => {
      $(this).text('Add to Cart').prop('disabled', false);
    }, 1200);
  });
});

});
