/* ==========================================================================
   Popular Medical Store — Interactive Scripts
   ========================================================================== */

(function () {
  "use strict";

  const branches = window.POPULAR_BRANCHES || {};

  function getBranchValue(path) {
    if (!path) return "";
    const parts = path.split(".");
    if (parts.length !== 2) return "";
    const branch = branches[parts[0]];
    return branch && branch[parts[1]] ? branch[parts[1]] : "";
  }

  function sanitizeTel(phone) {
    return phone.replace(/[^+\d]/g, "");
  }

  /* 1. Hydrate Centralized Branch & License Fields */
  function hydrateBranchFields() {
    document.querySelectorAll("[data-branch-field]").forEach((el) => {
      const val = getBranchValue(el.getAttribute("data-branch-field"));
      if (val) {
        el.textContent = val;
      }
    });

    document.querySelectorAll("[data-branch-tel]").forEach((el) => {
      const val = getBranchValue(el.getAttribute("data-branch-tel"));
      if (!val) return;
      el.setAttribute("href", "tel:" + sanitizeTel(val));

      // Update plain phone anchors without destroying button or labeled prefixes
      const hasChildStrong = el.querySelector("strong");
      const text = el.textContent.trim();
      if (!hasChildStrong && (text.startsWith("+") || text.startsWith("0"))) {
        el.textContent = val;
      }
    });
  }

  /* 2. Toast Helper */
  let toastTimer = null;
  function showToast(message) {
    const toast = document.getElementById("toast");
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.remove("show");
    }, 2800);
  }

  /* 3. Sticky Header Shadow */
  function initStickyHeader() {
    const header = document.getElementById("siteHeader");
    if (!header) return;
    const onScroll = () => {
      header.classList.toggle("scrolled", window.scrollY > 12);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  /* 4. Desktop Dropdown Menu */
  function initDropdowns() {
    const dropdowns = document.querySelectorAll("[data-dropdown]");
    dropdowns.forEach((dropdown) => {
      const trigger = dropdown.querySelector(".dropdown-trigger");
      if (!trigger) return;

      trigger.addEventListener("click", (e) => {
        e.stopPropagation();
        const isOpen = dropdown.classList.toggle("open");
        trigger.setAttribute("aria-expanded", String(isOpen));
      });

      dropdown.addEventListener("keydown", (event) => {
        if (event.key !== "Escape" || !dropdown.classList.contains("open")) return;
        dropdown.classList.remove("open");
        trigger.setAttribute("aria-expanded", "false");
        trigger.focus();
      });

      dropdown.addEventListener("focusout", (event) => {
        if (dropdown.contains(event.relatedTarget)) return;
        dropdown.classList.remove("open");
        trigger.setAttribute("aria-expanded", "false");
      });
    });

    document.addEventListener("click", () => {
      dropdowns.forEach((dropdown) => {
        dropdown.classList.remove("open");
        const trigger = dropdown.querySelector(".dropdown-trigger");
        if (trigger) trigger.setAttribute("aria-expanded", "false");
      });
    });
  }

  /* 5. Mobile Navigation Drawer */
  function initMobileDrawer() {
    const menuToggle = document.getElementById("menuToggle");
    const mobileDrawer = document.getElementById("mobileDrawer");
    const drawerClose = document.getElementById("drawerClose");
    if (!menuToggle || !mobileDrawer) return;

    const closeDrawer = () => {
      mobileDrawer.classList.remove("open");
      mobileDrawer.setAttribute("aria-hidden", "true");
      menuToggle.setAttribute("aria-expanded", "false");
      document.body.style.overflow = "";
      menuToggle.focus();
    };

    const openDrawer = () => {
      mobileDrawer.classList.add("open");
      mobileDrawer.setAttribute("aria-hidden", "false");
      menuToggle.setAttribute("aria-expanded", "true");
      document.body.style.overflow = "hidden";
      const firstLink = mobileDrawer.querySelector("a, button");
      if (firstLink) window.setTimeout(() => firstLink.focus(), 0);
    };

    menuToggle.addEventListener("click", openDrawer);
    if (drawerClose) drawerClose.addEventListener("click", closeDrawer);

    mobileDrawer.addEventListener("click", (e) => {
      if (e.target === mobileDrawer) closeDrawer();
    });

    mobileDrawer.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", closeDrawer);
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && mobileDrawer.classList.contains("open")) {
        closeDrawer();
      }
      if (e.key === "Tab" && mobileDrawer.classList.contains("open")) {
        const focusable = Array.from(mobileDrawer.querySelectorAll("a, button:not([disabled])"));
        if (!focusable.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    });
  }

  /* 6. Copy License ID Buttons */
  function initCopyButtons() {
    document.querySelectorAll("[data-copy-field]").forEach((btn) => {
      if (btn.disabled) {
        const value = getBranchValue(btn.dataset.copyField);
        if (!value || value === "Pending confirmation") {
          const label = document.createElement("span");
          label.className = "pending-note";
          label.textContent = "Pending confirmation";
          btn.replaceWith(label);
          return;
        }
        btn.disabled = false;
      }
      btn.addEventListener("click", () => {
        const field = btn.getAttribute("data-copy-field");
        const value = getBranchValue(field) || btn.textContent.trim();
        if (!value) return;

        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(value).then(() => {
            showToast("Copied ID: " + value);
          }).catch(() => {
            showToast("ID: " + value);
          });
        } else {
          showToast("ID: " + value);
        }
      });
    });
  }

  /* 8. Gallery Lightbox */
  function initGalleryLightbox() {
    const items = Array.from(document.querySelectorAll("#galleryGrid .gallery-item"));
    const lightbox = document.getElementById("lightbox");
    if (!items.length || !lightbox) return;

    const lbImg = document.getElementById("lightboxImg");
    const lbTitle = document.getElementById("lightboxTitle");
    const lbCount = document.getElementById("lightboxCount");
    const lbClose = document.getElementById("lightboxClose");
    const lbPrev = document.getElementById("lightboxPrev");
    const lbNext = document.getElementById("lightboxNext");

    let currentIndex = 0;
    let lastFocusedElement = null;

    const galleryData = items.map((item) => {
      const img = item.querySelector("img");
      const caption = item.querySelector(".gallery-caption");
      return {
        src: img ? img.getAttribute("src") : "",
        caption: caption ? caption.textContent.trim() : ""
      };
    });

    function renderSlide(idx) {
      currentIndex = (idx + galleryData.length) % galleryData.length;
      const slide = galleryData[currentIndex];
      lbImg.src = slide.src;
      lbTitle.textContent = slide.caption;
      lbCount.textContent = (currentIndex + 1) + " / " + galleryData.length;
    }

    function openLightbox(idx) {
      lastFocusedElement = document.activeElement;
      renderSlide(idx);
      lightbox.classList.add("open");
      lightbox.setAttribute("aria-hidden", "false");
      document.body.style.overflow = "hidden";
      if (lbClose) window.setTimeout(() => lbClose.focus(), 0);
    }

    function closeLightbox() {
      lightbox.classList.remove("open");
      lightbox.setAttribute("aria-hidden", "true");
      document.body.style.overflow = "";
      if (lastFocusedElement && typeof lastFocusedElement.focus === "function") {
        lastFocusedElement.focus();
      }
    }

    items.forEach((item, index) => {
      item.addEventListener("click", () => openLightbox(index));
      item.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openLightbox(index);
        }
      });
    });

    if (lbClose) lbClose.addEventListener("click", closeLightbox);
    if (lbPrev) lbPrev.addEventListener("click", () => renderSlide(currentIndex - 1));
    if (lbNext) lbNext.addEventListener("click", () => renderSlide(currentIndex + 1));

    lightbox.addEventListener("click", (e) => {
      if (e.target === lightbox) closeLightbox();
    });

    document.addEventListener("keydown", (e) => {
      if (!lightbox.classList.contains("open")) return;
      if (e.key === "Escape") closeLightbox();
      if (e.key === "ArrowLeft") renderSlide(currentIndex - 1);
      if (e.key === "ArrowRight") renderSlide(currentIndex + 1);
      if (e.key === "Tab") {
        const controls = [lbClose, lbPrev, lbNext].filter(Boolean);
        const first = controls[0];
        const last = controls[controls.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    });
  }

  /* 9. Pharmacy stock inquiry */
  function initInquiryForm() {
    const form = document.getElementById("medicineInquiryForm");
    const feedback = document.getElementById("inquiryFeedback");
    if (!form || !feedback) return;

    const branchInput = form.elements.inquiryBranch;
    const itemInput = form.elements.medicineList;
    const prepare = form.querySelector("[type='submit']");
    if (!branchInput || !itemInput || !prepare) return;

    form.addEventListener("input", () => {
      itemInput.setCustomValidity("");
      feedback.replaceChildren();
      feedback.classList.remove("show");
    });
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const items = itemInput.value.trim();
      if (!items) {
        itemInput.setCustomValidity("Enter a medicine or surgical item.");
        itemInput.reportValidity();
        return;
      }

      const message = "Medicine availability inquiry\nBranch: " + branchInput.value + "\nItems: " + items;
      const link = document.createElement("a");
      link.href = "https://wa.me/917800001895?text=" + encodeURIComponent(message);
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = "Review and send in WhatsApp";
      feedback.replaceChildren("Your message is ready. ", link, " (opens in a new tab).");
      feedback.classList.add("show");
      link.focus();
    });
    prepare.disabled = false;
  }

  /* 10. UPFSDA Medicine Price List (Search, Pagination & Full-Screen View) */
  function initMedicinePriceList() {
    const section = document.getElementById("price-list");
    if (!section) return;

    const data = Array.isArray(window.POPULAR_MEDICINE_PRICES) ? window.POPULAR_MEDICINE_PRICES : [];
    const meta = window.POPULAR_PRICE_LIST_META || {};

    const searchForm = document.getElementById("priceSearchForm");
    const searchInput = document.getElementById("priceSearchInput");
    const clearBtn = document.getElementById("priceSearchClear");
    const tbody = document.getElementById("priceTableBody");
    const countEl = document.getElementById("priceShowingCount");
    const updatedEl = document.getElementById("priceUpdatedOn");
    const pageInfoEl = document.getElementById("pricePageInfo");
    const prevBtn = document.getElementById("pricePrevBtn");
    const nextBtn = document.getElementById("priceNextBtn");
    const fullscreenBtn = document.getElementById("priceFullscreenBtn");
    const panel = document.getElementById("priceListPanel");

    if (!tbody) return;
    if (updatedEl && meta.updatedOn) {
      updatedEl.textContent = "Prices as on " + meta.updatedOn;
    }

    const pageSize = 10;
    let currentPage = 1;
    let filtered = data.slice();

    function formatInr(val) {
      const num = Number(val);
      if (Number.isNaN(num)) return "—";
      return "₹" + num.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    }

    function renderTable() {
      const total = filtered.length;
      const totalPages = Math.max(1, Math.ceil(total / pageSize));
      if (currentPage > totalPages) currentPage = totalPages;

      const startIdx = (currentPage - 1) * pageSize;
      const slice = filtered.slice(startIdx, startIdx + pageSize);

      tbody.replaceChildren();

      if (!slice.length) {
        const tr = document.createElement("tr");
        const td = document.createElement("td");
        td.colSpan = 5;
        td.className = "price-empty-row";
        td.textContent = "No matching medicines found. Try another manufacturer, brand, or generic drug name.";
        tr.appendChild(td);
        tbody.appendChild(tr);
      } else {
        slice.forEach((item) => {
          const tr = document.createElement("tr");

          const tdMfr = document.createElement("td");
          tdMfr.className = "price-mfr";
          tdMfr.textContent = item.manufacturer;

          const tdBrand = document.createElement("td");
          tdBrand.className = "price-brand";
          tdBrand.textContent = item.brand;

          const tdGen = document.createElement("td");
          tdGen.className = "price-generic";
          tdGen.textContent = item.generic;

          const tdPtr = document.createElement("td");
          tdPtr.className = "price-num mono";
          tdPtr.textContent = formatInr(item.ptr);

          const tdPtc = document.createElement("td");
          tdPtc.className = "price-num price-ptc mono";
          tdPtc.textContent = formatInr(item.ptc);

          tr.append(tdMfr, tdBrand, tdGen, tdPtr, tdPtc);
          tbody.appendChild(tr);
        });
      }

      if (countEl) {
        if (total === 0) {
          countEl.textContent = "Showing 0 of " + data.length + " items";
        } else {
          const from = startIdx + 1;
          const to = Math.min(startIdx + slice.length, total);
          countEl.textContent = "Showing " + from + "–" + to + " of " + total + " items";
        }
      }

      if (pageInfoEl) {
        pageInfoEl.textContent = "Page " + currentPage + " of " + totalPages;
      }
      if (prevBtn) prevBtn.disabled = currentPage <= 1;
      if (nextBtn) nextBtn.disabled = currentPage >= totalPages;
    }

    function applyFilter() {
      const q = (searchInput ? searchInput.value : "").trim().toLowerCase();
      if (clearBtn) clearBtn.hidden = !q;
      if (!q) {
        filtered = data.slice();
      } else {
        filtered = data.filter((item) =>
          item.manufacturer.toLowerCase().includes(q) ||
          item.brand.toLowerCase().includes(q) ||
          item.generic.toLowerCase().includes(q)
        );
      }
      currentPage = 1;
      renderTable();
    }

    if (searchForm) {
      searchForm.addEventListener("submit", (e) => {
        e.preventDefault();
        applyFilter();
      });
    }
    if (searchInput) {
      searchInput.addEventListener("input", applyFilter);
    }
    if (clearBtn && searchInput) {
      clearBtn.addEventListener("click", () => {
        searchInput.value = "";
        applyFilter();
        searchInput.focus();
      });
    }
    if (prevBtn) {
      prevBtn.addEventListener("click", () => {
        if (currentPage > 1) {
          currentPage -= 1;
          renderTable();
        }
      });
    }
    if (nextBtn) {
      nextBtn.addEventListener("click", () => {
        const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
        if (currentPage < totalPages) {
          currentPage += 1;
          renderTable();
        }
      });
    }

    if (fullscreenBtn && panel) {
      const toggleFullscreen = (forceState) => {
        const next = typeof forceState === "boolean" ? forceState : !panel.classList.contains("is-fullscreen");
        panel.classList.toggle("is-fullscreen", next);
        document.body.style.overflow = next ? "hidden" : "";
        fullscreenBtn.setAttribute("aria-pressed", String(next));
        fullscreenBtn.textContent = next ? "Exit full screen" : "Full screen";
      };

      fullscreenBtn.addEventListener("click", () => toggleFullscreen());
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && panel.classList.contains("is-fullscreen")) {
          toggleFullscreen(false);
        }
      });
    }

    renderTable();
  }

  /* 11. Homepage Branch Licence Switcher (Fatima Hospital Card Style) */
  function initLicenceBranchTabs() {
    const card = document.getElementById("homeLicenceCard");
    const tabs = document.querySelectorAll("[data-licence-branch]");
    if (!card || !tabs.length) return;

    function renderBranch(key) {
      const data = branches[key];
      if (!data) return;
      card.querySelectorAll("[data-licence-slot]").forEach((el) => {
        const field = el.getAttribute("data-licence-slot");
        if (field && data[field]) {
          el.textContent = data[field];
        }
      });
    }

    tabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        const key = tab.getAttribute("data-licence-branch");
        tabs.forEach((btn) => {
          const active = btn === tab;
          btn.classList.toggle("active", active);
          btn.setAttribute("aria-selected", String(active));
        });
        renderBranch(key);
      });
    });

    renderBranch("blw");
  }

  /* 12. Footer Year */
  function setCurrentYear() {
    const yearEl = document.getElementById("currentYear");
    if (yearEl) {
      yearEl.textContent = String(new Date().getFullYear());
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    hydrateBranchFields();
    initStickyHeader();
    initDropdowns();
    initMobileDrawer();
    initCopyButtons();
    initGalleryLightbox();
    initInquiryForm();
    initMedicinePriceList();
    initLicenceBranchTabs();
    setCurrentYear();
  });
})();
