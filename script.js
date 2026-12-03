/* ==========================================================
   D. P. Consultancy - script.js
   1. Mobile menu toggle
   2. WhatsApp links
   3. "Open now / Closed now" badge (Mon to Sat, plus status.json override)
   4. Contact form checks (email or WhatsApp)
   5. Fade-in on scroll
   ========================================================== */

(function () {
  "use strict";

  /* ---------- Settings: change these here ---------- */
  var CONFIG = {
    // PLACEHOLDER: confirm which of the owners' numbers is used on WhatsApp.
    // Format: country code + number, no spaces or "+".
    whatsappNumber: "919837634996",
    whatsappGreeting: "Hello D. P. Consultancy, I would like to know more about your services.",

    // Where the contact form email goes.
    email: "deepak3207@gmail.com",

    // Opening hours (24-hour clock, India time).
    openHour: 12,
    closeHour: 18,
    timeZone: "Asia/Kolkata",

    // Days the office is open: Sunday = 0 ... Saturday = 6. Monday to Saturday here.
    // Use null to treat every day as open.
    openDays: [1, 2, 3, 4, 5, 6],

    // The owner edits this small file on GitHub to close or reopen the office (see status.json).
    statusFile: "status.json"
  };

  function all(selector) {
    return Array.prototype.slice.call(document.querySelectorAll(selector));
  }

  /* ---------- 1. Mobile menu toggle ---------- */
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("site-nav");

  function setMenu(open) {
    if (!toggle || !nav) {
      return;
    }
    nav.classList.toggle("open", open);
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  }

  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      setMenu(toggle.getAttribute("aria-expanded") !== "true");
    });

    all("#site-nav a").forEach(function (link) {
      link.addEventListener("click", function () {
        setMenu(false);
      });
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") {
        setMenu(false);
      }
    });
  }

  /* ---------- 2. WhatsApp links ---------- */
  function whatsappUrl(text) {
    return "https://wa.me/" + CONFIG.whatsappNumber + "?text=" + encodeURIComponent(text);
  }

  all(".js-whatsapp").forEach(function (link) {
    link.href = whatsappUrl(CONFIG.whatsappGreeting);
    link.target = "_blank";
    link.rel = "noopener";
  });

  /* ---------- 3. Open now / Closed now badge ---------- */
  function formatHour(hour) {
    var suffix = hour >= 12 ? "PM" : "AM";
    var h = hour % 12 === 0 ? 12 : hour % 12;
    return h + ":00 " + suffix;
  }

  function indiaNow() {
    try {
      var parts = new Intl.DateTimeFormat("en-GB", {
        timeZone: CONFIG.timeZone,
        weekday: "short",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false
      }).formatToParts(new Date());

      var values = {};
      parts.forEach(function (part) {
        values[part.type] = part.value;
      });

      var dayNumbers = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
      return {
        day: dayNumbers[values.weekday],
        minutes: (parseInt(values.hour, 10) % 24) * 60 + parseInt(values.minute, 10)
      };
    } catch (error) {
      return null;
    }
  }

  var DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

  // Manual override, read from status.json. The owner edits that file to close or reopen.
  var override = { mode: "auto", message: "" };

  function loadOverride(done) {
    if (!window.fetch) {
      done();
      return;
    }
    fetch(CONFIG.statusFile + "?t=" + Date.now(), { cache: "no-store" })
      .then(function (response) {
        if (!response.ok) {
          throw new Error("status file not found");
        }
        return response.json();
      })
      .then(function (data) {
        if (data && (data.mode === "auto" || data.mode === "open" || data.mode === "closed")) {
          override.mode = data.mode;
          override.message = typeof data.message === "string" ? data.message.slice(0, 80) : "";
        }
      })
      .catch(function () {
        override = { mode: "auto", message: "" };
      })
      .then(done);
  }

  function nextOpenText(now) {
    for (var i = 0; i <= 7; i++) {
      var day = (now.day + i) % 7;
      var dayIsOpen = !CONFIG.openDays || CONFIG.openDays.indexOf(day) !== -1;
      if (!dayIsOpen) {
        continue;
      }
      if (i === 0 && now.minutes >= CONFIG.openHour * 60) {
        continue; // today's opening time has already passed
      }
      var when = i === 0 ? "today" : i === 1 ? "tomorrow" : DAY_NAMES[day];
      return "opens " + when + " " + formatHour(CONFIG.openHour);
    }
    return "";
  }

  function updateStatus() {
    var badges = all(".js-open-status");
    if (!badges.length) {
      return;
    }

    var now = indiaNow();
    var text;
    var state = "";

    if (override.mode === "closed") {
      text = override.message || "Closed today";
      state = "is-closed";
    } else if (override.mode === "open") {
      text = override.message || "Open now";
      state = "is-open";
    } else if (!now) {
      text = "Mon to Sat, " + formatHour(CONFIG.openHour) + " to " + formatHour(CONFIG.closeHour);
    } else {
      var dayIsOpen = !CONFIG.openDays || CONFIG.openDays.indexOf(now.day) !== -1;
      var isOpen =
        dayIsOpen &&
        now.minutes >= CONFIG.openHour * 60 &&
        now.minutes < CONFIG.closeHour * 60;

      if (isOpen) {
        text = "Open now \u00B7 until " + formatHour(CONFIG.closeHour);
        state = "is-open";
      } else {
        var next = nextOpenText(now);
        text = "Closed now" + (next ? " \u00B7 " + next : "");
        state = "is-closed";
      }
    }

    badges.forEach(function (badge) {
      badge.textContent = text;
      badge.classList.remove("is-open", "is-closed");
      if (state) {
        badge.classList.add(state);
      }
    });
  }

  loadOverride(updateStatus);
  window.setInterval(updateStatus, 60000); // re-check the clock every minute
  window.setInterval(function () {
    loadOverride(updateStatus); // re-read status.json every 5 minutes
  }, 300000);

  /* ---------- 4. Contact form ---------- */
  var form = document.getElementById("contact-form");

  if (form) {
    var statusBox = document.getElementById("form-status");
    var waButton = document.getElementById("wa-send");
    var fieldNames = ["name", "phone", "email", "message"];

    // Pre-select the service when arriving from the Services page (contact.html?service=sip)
    var wanted = new URLSearchParams(window.location.search).get("service");
    if (wanted && form.elements.service) {
      var match = Array.prototype.some.call(form.elements.service.options, function (option) {
        return option.value === wanted;
      });
      if (match) {
        form.elements.service.value = wanted;
      }
    }

    var cleanPhone = function (value) {
      var digits = value.replace(/\D/g, "");
      if (digits.length === 12 && digits.indexOf("91") === 0) {
        digits = digits.slice(2);
      } else if (digits.length === 11 && digits.charAt(0) === "0") {
        digits = digits.slice(1);
      }
      return digits;
    };

    var validate = function () {
      var errors = {};
      var name = form.elements.name.value.trim();
      var phone = cleanPhone(form.elements.phone.value);
      var email = form.elements.email.value.trim();
      var message = form.elements.message.value.trim();

      if (name.length < 2) {
        errors.name = "Please enter your name.";
      }
      if (!/^[6-9]\d{9}$/.test(phone)) {
        errors.phone = "Please enter a valid 10-digit mobile number.";
      }
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        errors.email = "Please enter a valid email address, or leave it blank.";
      }
      if (message.length < 10) {
        errors.message = "Please write a short message (at least 10 characters).";
      }
      return errors;
    };

    var showErrors = function (errors) {
      fieldNames.forEach(function (key) {
        var input = form.elements[key];
        var box = document.getElementById("err-" + key);
        var message = errors[key] || "";
        box.textContent = message;
        input.classList.toggle("invalid", Boolean(message));
        input.setAttribute("aria-invalid", message ? "true" : "false");
      });

      var firstBad = fieldNames.filter(function (key) {
        return errors[key];
      })[0];
      if (firstBad) {
        form.elements[firstBad].focus();
      }
    };

    var buildText = function () {
      var service = form.elements.service;
      var serviceLabel = service.value ? service.options[service.selectedIndex].text : "Not specified";
      var email = form.elements.email.value.trim();

      return [
        "Hello D. P. Consultancy,",
        "",
        "Name: " + form.elements.name.value.trim(),
        "Phone: " + cleanPhone(form.elements.phone.value),
        "Email: " + (email || "Not given"),
        "Interested in: " + serviceLabel,
        "",
        form.elements.message.value.trim()
      ].join("\n");
    };

    // Clear an error as soon as the visitor edits that field
    fieldNames.forEach(function (key) {
      form.elements[key].addEventListener("input", function () {
        document.getElementById("err-" + key).textContent = "";
        form.elements[key].classList.remove("invalid");
        form.elements[key].setAttribute("aria-invalid", "false");
      });
    });

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var errors = validate();
      showErrors(errors);

      if (Object.keys(errors).length) {
        statusBox.textContent = "";
        return;
      }

      var subject = "Website enquiry from " + form.elements.name.value.trim();
      window.location.href =
        "mailto:" + CONFIG.email +
        "?subject=" + encodeURIComponent(subject) +
        "&body=" + encodeURIComponent(buildText());

      statusBox.textContent =
        "Thank you, " + form.elements.name.value.trim() +
        ". Your email app should open with the message ready to send. " +
        "If it does not, please call or use the WhatsApp button.";
    });

    if (waButton) {
      waButton.addEventListener("click", function () {
        var errors = validate();
        showErrors(errors);

        if (Object.keys(errors).length) {
          statusBox.textContent = "";
          return;
        }

        window.open(whatsappUrl(buildText()), "_blank", "noopener");
        statusBox.textContent = "WhatsApp should open with your message ready to send.";
      });
    }
  }

  /* ---------- 5. Fade-in on scroll ---------- */
  var revealItems = all(".reveal");

  if ("IntersectionObserver" in window) {
    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    revealItems.forEach(function (item) {
      observer.observe(item);
    });
  } else {
    revealItems.forEach(function (item) {
      item.classList.add("visible");
    });
  }
})();
