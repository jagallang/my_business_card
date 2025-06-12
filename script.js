document.addEventListener("DOMContentLoaded", function () {
  const form = document.getElementById("cardForm");

  form.addEventListener("submit", function (e) {
    e.preventDefault();

    const name = document.getElementById("name").value;
    const position = document.getElementById("position").value;
    const phone = document.getElementById("phone").value;
    const email = document.getElementById("email").value;
    const company = document.getElementById("company").value;

    document.getElementById("previewName").textContent = name;
    document.getElementById("previewPosition").textContent = position;
    document.getElementById("previewPhone").textContent = `📞 ${phone}`;
    document.getElementById("previewEmail").textContent = `✉️ ${email}`;
    document.getElementById("previewCompany").textContent = `🏢 ${company}`;

    document.getElementById("previewCard").style.display = "block";
  });
});
