/* ===== EDIT DITO LANG kapag nagbago ang rating sa Booking.com ===== */
window.BOOKING_RATING = { score: "9.1", count: 59 };

document.addEventListener("DOMContentLoaded", function () {
  var r = window.BOOKING_RATING;
  var text = r.score + " \u00b7 " + r.count + " Reviews";
  document.querySelectorAll("[data-booking-rating]").forEach(function (el) {
    el.textContent = text;
  });
});
