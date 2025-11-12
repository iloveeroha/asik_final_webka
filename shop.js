$(document).ready(function () {
  const products = [
    { id: 1, name: "Dumbbell Set", category: "equipment", price: 15000, img: "imgg1.jpg" },
    { id: 2, name: "Yoga Mat", category: "equipment", price: 8000, img: "imgg2.jpg" },
    { id: 3, name: "Protein Powder", category: "supplements", price: 12000, img: "imgg3.jpeg" },
    { id: 4, name: "Shaker Bottle", category: "accessories", price: 3500, img: "imgg4.jpg" },
    { id: 5, name: "Gym Gloves", category: "apparel", price: 4000, img: "imgg5.jpg" },
    { id: 6, name: "Resistance Bands", category: "equipment", price: 7000, img: "imgg6.webp" }
  ];

  let cart = JSON.parse(localStorage.getItem("truegym_shop_cart")) || [];

  function displayProducts(category = "all") {
    const container = $("#productsContainer");
    container.empty();

    const filtered = category === "all" ? products : products.filter(p => p.category === category);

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

  $("#categoryFilter").on("change", function () {
    displayProducts($(this).val());
  });

  $(document).on("click", ".add-to-cart", function () {
    const id = $(this).data("id");
    const product = products.find(p => p.id === id);

    if (!product) return;

    const existing = cart.find(item => item.id === id);
    if (existing) existing.quantity++;
    else cart.push({ ...product, quantity: 1 });

    localStorage.setItem("truegym_shop_cart", JSON.stringify(cart));

    $(this).text("Added!").prop("disabled", true);
    setTimeout(() => {
      $(this).text("Add to Cart").prop("disabled", false);
    }, 1200);
  });

  displayProducts();
});
