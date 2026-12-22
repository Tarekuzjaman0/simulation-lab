/* সিমুলেশন ল্যাব — Upgraded Crisp 2D Canvas Engine for all 80 Non-Physics Simulations */
(function () {
  'use strict';

  var FONT = '"Hind Siliguri","Noto Sans Bengali",system-ui,sans-serif';
  var BN_D = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  function bn(v, d) {
    return Number(v).toFixed(d == null ? 0 : d).replace(/[0-9]/g, function (x) { return BN_D[x]; });
  }

  function createEngine(canvas, C) {
    var ctx = canvas.getContext('2d');
    var W = 720, H = 440;
    var TEAL = '#0F766E', TEAL_L = '#99F6E4', AMBER = '#D97706', DARK = '#16201D', GRAY = '#647470', LIGHT = '#E2E8E6', BLUE = '#2563EB', RED = '#DC2626', PURPLE = '#7C3AED', GREEN = '#16A34A';

    // HiDPI setup for crisp Bengali typography
    function resize() {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();

    function norm(v, vr) { return vr && vr.max > vr.min ? Math.max(0, Math.min(1, (v - vr.min) / (vr.max - vr.min))) : 0; }
    function line(x1, y1, x2, y2, c, w) {
      ctx.strokeStyle = c; ctx.lineWidth = w || 2.5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    }
    function circ(x, y, r, fill, stroke, lw) {
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
      if (fill) { ctx.fillStyle = fill; ctx.fill(); }
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 2.5; ctx.stroke(); }
    }
    function rr(x, y, w, h, r) {
      r = Math.min(r, w / 2, h / 2);
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    }
    function rect(x, y, w, h, fill, stroke, r) {
      if (r) { rr(x, y, w, h, r); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2.5; ctx.stroke(); } }
      else { if (fill) { ctx.fillStyle = fill; ctx.fillRect(x, y, w, h); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2.5; ctx.strokeRect(x, y, w, h); } }
    }
    function txt(s, x, y, size, color, align, weight) {
      ctx.fillStyle = color || DARK;
      ctx.font = (weight || '700') + ' ' + (size || 18) + 'px ' + FONT;
      ctx.textAlign = align || 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(s, x, y);
    }
    function pill(s, x, y, bg, fg, size) {
      ctx.font = '700 ' + (size || 15) + 'px ' + FONT;
      var tw = ctx.measureText(s).width + 24;
      rect(x - tw / 2, y - 16, tw, 32, bg || '#E6F4F1', null, 16);
      txt(s, x, y, size || 15, fg || TEAL);
    }
    function arrow(x1, y1, x2, y2, c, w) {
      line(x1, y1, x2, y2, c, w || 3);
      var a = Math.atan2(y2 - y1, x2 - x1);
      line(x2, y2, x2 - 12 * Math.cos(a - 0.5), y2 - 12 * Math.sin(a - 0.5), c, w || 3);
      line(x2, y2, x2 - 12 * Math.cos(a + 0.5), y2 - 12 * Math.sin(a + 0.5), c, w || 3);
    }
    function beaker(x, y, w, h, lvl, col, label) {
      lvl = Math.max(0.06, Math.min(0.95, lvl));
      var lh = (h - 14) * lvl;
      ctx.save();
      rr(x + 4, y + h - lh - 4, w - 8, lh, 6);
      ctx.fillStyle = col;
      ctx.fill();
      ctx.restore();
      // glass rim & sides
      ctx.strokeStyle = '#475569'; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x - 6, y); ctx.lineTo(x, y + 6); ctx.lineTo(x, y + h - 8);
      ctx.quadraticCurveTo(x, y + h, x + 10, y + h);
      ctx.lineTo(x + w - 10, y + h);
      ctx.quadraticCurveTo(x + w, y + h, x + w, y + h - 8);
      ctx.lineTo(x + w, y + 6); ctx.lineTo(x + w + 6, y);
      ctx.stroke();
      // graduations
      for (var i = 1; i <= 4; i++) {
        var gy = y + h - (h * i) / 5;
        line(x + 6, gy, x + 18, gy, 'rgba(71,85,105,0.45)', 1.5);
      }
      if (label) txt(label, x + w / 2, y + h + 22, 15, GRAY, 'center', '600');
    }
    function phColor(ph) {
      var stops = [
        [0, '#DC2626'], [2, '#EA580C'], [4, '#F59E0B'], [6, '#84CC16'],
        [7, '#16A34A'], [8, '#06B6D4'], [10, '#2563EB'], [12, '#4F46E5'], [14, '#7E22CE']
      ];
      ph = Math.max(0, Math.min(14, ph));
      for (var i = 0; i < stops.length - 1; i++) {
        if (ph >= stops[i][0] && ph <= stops[i + 1][0]) return stops[i][1];
      }
      return '#16A34A';
    }
    function particles(x, y, w, h, n, col, t, speed) {
      var sp = speed || 1;
      for (var i = 0; i < n; i++) {
        var px = x + ((i * 53 + t * 24 * sp * (0.7 + (i % 3) * 0.4)) % Math.max(10, w));
        var py = y + ((i * 37 + Math.sin(t * 2 * sp + i) * 18 + t * 12 * sp) % Math.max(10, h));
        circ(px, py, 5, col);
      }
    }
    function flame(x, y, s, t) {
      var cols = [['rgba(220,38,38,0.85)', '#F97316'], ['rgba(249,115,22,0.9)', '#FBBF24'], ['rgba(253,224,71,0.95)', '#FEF9C3']];
      for (var i = 0; i < 3; i++) {
        var f = 1 + Math.sin(t * 11 + i * 2) * 0.1;
        var w = s * (1 - i * 0.28), h = s * 2 * (1 - i * 0.25) * f;
        var g = ctx.createLinearGradient(x, y, x, y - h);
        g.addColorStop(0, cols[i][0]); g.addColorStop(1, cols[i][1]);
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.moveTo(x - w / 2, y);
        ctx.quadraticCurveTo(x - w / 2, y - h * 0.6, x + Math.sin(t * 9 + i) * 4, y - h);
        ctx.quadraticCurveTo(x + w / 2, y - h * 0.6, x + w / 2, y);
        ctx.closePath(); ctx.fill();
      }
    }
    function sun(x, y, r, t, intensity) {
      var g = ctx.createRadialGradient(x, y, r * 0.2, x, y, r * (1.8 + intensity * 0.9));
      g.addColorStop(0, 'rgba(251,191,36,' + (0.4 + intensity * 0.5) + ')');
      g.addColorStop(1, 'rgba(251,191,36,0)');
      circ(x, y, r * (1.8 + intensity * 0.9), g);
      circ(x, y, r, '#FBBF24', '#F59E0B', 2);
      for (var i = 0; i < 8; i++) {
        var a = i * Math.PI / 4 + t * 0.3;
        line(x + Math.cos(a) * (r + 8), y + Math.sin(a) * (r + 8), x + Math.cos(a) * (r + 18 + intensity * 12), y + Math.sin(a) * (r + 18 + intensity * 12), '#F59E0B', 3);
      }
    }
    function plant(x, y, s, t) {
      line(x, y, x, y - 125 * s, '#15803D', 6);
      for (var i = 0; i < 6; i++) {
        var side = i % 2 === 0 ? -1 : 1;
        ctx.save();
        ctx.translate(x, y - 48 * s - i * 13 * s);
        ctx.rotate(side * (0.45 + Math.sin(t * 1.4 + i) * 0.04));
        ctx.fillStyle = i % 2 ? '#16A34A' : '#22C55E';
        ctx.beginPath(); ctx.ellipse(side * 34 * s, 0, 34 * s, 13 * s, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      // pot
      ctx.fillStyle = '#B45309';
      ctx.beginPath(); ctx.moveTo(x - 42 * s, y); ctx.lineTo(x + 42 * s, y); ctx.lineTo(x + 30 * s, y + 34 * s); ctx.lineTo(x - 30 * s, y + 34 * s); ctx.closePath(); ctx.fill();
    }
    function axes(ox, oy, pw, ph, xLbl, yLbl) {
      line(ox, oy, ox + pw, oy, '#64748B', 2.2);
      line(ox, oy, ox, oy - ph, '#64748B', 2.2);
      if (xLbl) txt(xLbl, ox + pw / 2, oy + 28, 14, GRAY, 'center', '600');
      if (yLbl) {
        ctx.save(); ctx.translate(ox - 28, oy - ph / 2); ctx.rotate(-Math.PI / 2);
        txt(yLbl, 0, 0, 14, GRAY, 'center', '600'); ctx.restore();
      }
    }
    function curve(ox, oy, pw, ph, fn, col, w) {
      ctx.strokeStyle = col || TEAL; ctx.lineWidth = w || 3.5;
      ctx.beginPath();
      for (var i = 0; i <= 50; i++) {
        var u = i / 50;
        var y = fn(u);
        i === 0 ? ctx.moveTo(ox + u * pw, y) : ctx.lineTo(ox + u * pw, y);
      }
      ctx.stroke();
    }
    function gridCells(x, y, cols, rows, sz, gap, activeCount, activeCol, offCol) {
      for (var r = 0; r < rows; r++) for (var c = 0; c < cols; c++) {
        var i = r * cols + c;
        rect(x + c * (sz + gap), y + r * (sz + gap), sz, sz, i < activeCount ? activeCol : (offCol || '#EEF2F1'), '#CBD5E1', 6);
      }
    }
    function fish(x, y, s, col) {
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.ellipse(x, y, 36 * s, 16 * s, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(x - 32 * s, y); ctx.lineTo(x - 56 * s, y - 16 * s); ctx.lineTo(x - 56 * s, y + 16 * s); ctx.closePath(); ctx.fill();
      circ(x + 20 * s, y - 4 * s, 3.5, '#FFFFFF');
    }
    function cow(x, y, s) {
      ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = '#647470'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.ellipse(x, y, 90 * s, 48 * s, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      circ(x - 24 * s, y - 8 * s, 20 * s, '#94A3B8'); circ(x + 28 * s, y + 10 * s, 15 * s, '#94A3B8');
      circ(x + 98 * s, y - 24 * s, 30 * s, '#FFFFFF', '#647470');
      [-58, -28, 38, 68].forEach(function (dx) { line(x + dx * s, y + 40 * s, x + dx * s, y + 96 * s, '#475569', 6); });
      circ(x + 110 * s, y - 29 * s, 4, DARK);
    }

    function header(title, resText) {
      // Soft top banner inside canvas
      rect(0, 0, W, 56, '#F8FAFC');
      line(0, 56, W, 56, '#E2E8E6', 1.5);
      txt(title, 22, 28, 17, DARK, 'left', '700');
      if (resText) pill(resText, W - 110, 28, '#E6F4F1', TEAL, 15);
    }

    function render(a, b, val, t) {
      var na = norm(a, C.varA), nb = norm(b, C.varB);
      var slug = C.slug || '';
      var resBadge = C.resultName + ': ' + bn(val, C.dec) + (C.unit ? ' ' + C.unit : '');

      // Clean white paper canvas
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, W, H);

      // Subtle paper dot background
      ctx.fillStyle = '#E8EEEC';
      for (var gx = 32; gx < W; gx += 40) {
        for (var gy = 78; gy < H; gy += 40) {
          ctx.fillRect(gx, gy, 2, 2);
        }
      }

      // ---- 1. CHEMISTRY (ALL 16 UPGRADED & FIXED!) ----
      if (slug.indexOf('ph-scale') > -1 || slug.indexOf('soil-ph') > -1) {
        header(slug.indexOf('soil') > -1 ? 'মাটির pH ও উর্বরতা স্কেল' : 'pH স্কেল ও অম্ল-ক্ষার সূচক', 'pH = ' + bn(val, C.dec));
        // Beaker on left
        var col = phColor(val);
        beaker(65, 115, 150, 200, 0.35 + nb * 0.55, col + 'CC', slug.indexOf('soil') > -1 ? 'মাটির নমুনা' : 'দ্রবণ');
        particles(78, 150, 120, 145, Math.max(3, Math.round((7 - Math.min(7, val)) * 3)), 'rgba(255,255,255,0.75)', t, 0.8);
        txt('pH ' + bn(val, C.dec), 140, 240, 22, '#FFFFFF');
        // pH spectrum bar
        var bx = 265, bw = 410, by = 185, bh = 54;
        var stops = ['#DC2626', '#EA580C', '#F59E0B', '#FACC15', '#84CC16', '#16A34A', '#06B6D4', '#2563EB', '#4F46E5', '#7E22CE'];
        var sg = ctx.createLinearGradient(bx, 0, bx + bw, 0);
        stops.forEach(function (c, i) { sg.addColorStop(i / (stops.length - 1), c); });
        rect(bx, by, bw, bh, sg, '#CBD5E1', 12);
        for (var i = 0; i <= 14; i += 2) {
          txt(bn(i, 0), bx + (i / 14) * bw, by + bh + 22, 15, GRAY, 'center', '700');
        }
        var px = bx + Math.max(0, Math.min(1, val / 14)) * bw;
        arrow(px, by - 44, px, by - 6, DARK, 4);
        pill('pH ' + bn(val, 2), Math.max(bx + 48, Math.min(bx + bw - 48, px)), by - 64, '#16201D', '#FFFFFF', 15);
        txt('অম্লীয় (< ৭)', bx + 65, by + bh + 54, 15, RED, 'center', '700');
        txt('নিরপেক্ষ (৭)', bx + bw / 2, by + bh + 54, 15, GREEN, 'center', '700');
        txt('ক্ষারীয় (> ৭)', bx + bw - 65, by + bh + 54, 15, PURPLE, 'center', '700');
        // Indicator text
        var status = val < 6.8 ? 'অম্লীয় দ্রবণ (H⁺ বেশি)' : (val > 7.2 ? 'ক্ষারীয় দ্রবণ (OH⁻ বেশি)' : 'নিরপেক্ষ অবস্থা');
        pill(status, bx + bw / 2, 345, '#F8FAFC', col, 16);
        return;
      }

      if (slug.indexOf('mole-mass') > -1) {
        header('মোল ও ভরের ডিজিটাল তুলাযন্ত্র (w = n × M)', resBadge);
        // Digital balance base
        rect(160, 290, 400, 95, '#1E293B', null, 18);
        rect(250, 315, 220, 48, '#0F172A', '#334155', 10);
        txt(bn(val, C.dec) + ' গ্রাম', 360, 339, 26, '#34D399');
        // Platform
        rect(195, 270, 330, 22, '#94A3B8', '#64748B', 6);
        // Compound mound scaling with moles & molar mass
        var mr = 35 + na * 65;
        ctx.fillStyle = '#0F766E';
        ctx.beginPath(); ctx.ellipse(360, 270, mr * 1.45, Math.min(120, mr * 0.9), 0, Math.PI, 0); ctx.fill();
        // Molecule cluster inside mound
        var count = Math.max(3, Math.round(na * 18));
        for (var i = 0; i < count; i++) {
          var ang = (i / count) * Math.PI * 2 + t * 0.4;
          var rad = (i % 3 + 0.6) * 20;
          circ(360 + Math.cos(ang) * rad * 1.2, 232 - Math.abs(Math.sin(ang) * rad * 0.6), 6 + nb * 5, '#FDE047', '#B45309', 1.5);
        }
        txt(bn(a, C.varA.dec) + ' মোল × ' + bn(b, C.varB.dec) + ' গ্রাম/মোল', 360, 108, 19, DARK);
        return;
      }

      if (slug.indexOf('molarity') > -1) {
        header('ঘনমাত্রা / মোলারিটি (S = n / V)', resBadge);
        var conc = Math.min(1, val / 5);
        var colAlpha = (0.2 + conc * 0.78).toFixed(2);
        beaker(235, 110, 250, 240, 0.25 + nb * 0.68, 'rgba(124,58,237,' + colAlpha + ')', 'দ্রবণের আয়তন: ' + bn(b, C.varB.dec) + ' L');
        var dotN = Math.max(4, Math.round(na * 32));
        particles(255, 195 + (1 - nb) * 90, 210, 125 * (0.3 + nb * 0.6), dotN, '#FFFFFF', t, 0.9);
        txt(bn(val, C.dec) + ' M', 360, 245, 32, conc > 0.4 ? '#FFFFFF' : PURPLE);
        pill(conc > 0.65 ? 'গাঢ় দ্রবণ (অধিক দ্রাব)' : (conc < 0.25 ? 'পাতলা দ্রবণ' : 'মাঝারি ঘনমাত্রা'), 360, 86, '#F5F3FF', PURPLE, 15);
        return;
      }

      if (slug.indexOf('reaction-rate') > -1) {
        header('বিক্রিয়ার হার ও সংঘর্ষ তত্ত্ব', resBadge);
        rect(110, 105, 500, 260, '#FFF7ED', '#EA580C', 14);
        var count = Math.max(6, Math.round(6 + na * 26));
        var speed = 0.6 + nb * 2.8;
        particles(130, 125, 460, 220, count, '#EA580C', t, speed);
        particles(130, 125, 460, 220, Math.round(count * 0.7), '#0F766E', t + 1.3, speed);
        // Flash effective collisions
        if (nb > 0.4) {
          for (var i = 0; i < Math.round(nb * 5); i++) {
            var cx = 180 + ((i * 97 + t * 80) % 360);
            var cy = 150 + ((i * 73 + Math.sin(t * 4 + i) * 60 + 80) % 160);
            circ(cx, cy, 10 + Math.sin(t * 14 + i) * 5, 'rgba(250,204,21,0.55)');
          }
        }
        pill('তাপমাত্রা বেশি → অণুর গতি ও সংঘর্ষ দ্রুত → বিক্রিয়ার হার বেশি', 360, 405, '#FFFBEB', AMBER, 15);
        return;
      }

      if (slug.indexOf('solubility') > -1) {
        header('দ্রাব্যতা ও দ্রবীভূত লবণ', resBadge);
        beaker(220, 105, 280, 240, 0.25 + nb * 0.68, 'rgba(14,165,233,0.45)', 'পানির পরিমাণ: ' + bn(b, C.varB.dec) + ' g');
        var crystals = Math.max(4, Math.round(na * 28));
        particles(245, 200, 230, 110, crystals, '#FFFFFF', t, 0.7);
        // settled salt grains at bottom if solubility high
        for (var i = 0; i < Math.round(na * 16); i++) {
          rect(240 + (i * 15) % 235, 326 - (i % 3) * 6, 8, 6, '#F8FAFC', '#94A3B8', 2);
        }
        txt('মোট দ্রবীভূত: ' + bn(val, C.dec) + ' ' + C.unit, 360, 230, 20, '#0C4A6E');
        return;
      }

      if (slug.indexOf('enthalpy-heat') > -1) {
        header('তাপীয় বিক্রিয়া ও নির্গত তাপ (Q = n × ΔH)', resBadge);
        var intensity = Math.min(1, na * 0.6 + nb * 0.6);
        flame(270, 340, 36 + intensity * 38, t);
        flame(360, 340, 48 + intensity * 46, t + 1);
        flame(450, 340, 36 + intensity * 38, t + 2);
        rect(200, 340, 320, 18, '#334155', null, 6);
        // Thermometer on right
        rect(580, 100, 36, 220, '#F1F5F9', '#64748B', 18);
        var lvl = 0.2 + Math.min(0.78, intensity * 0.8);
        rect(588, 312 - lvl * 198, 20, lvl * 198, RED, null, 10);
        circ(598, 330, 28, RED, '#64748B', 2.5);
        txt('তাপমাত্রা ↑', 598, 82, 14, RED);
        pill('তাপোৎপাদী বিক্রিয়া: ' + bn(val, C.dec) + ' ' + C.unit + ' তাপ নির্গত', 320, 400, '#FEF2F2', RED, 15);
        return;
      }

      if (slug.indexOf('buffer-solution') > -1) {
        header('বাফার দ্রবণ ও হেন্ডারসন-হ্যাসেলব্যাক সমীকরণ', 'pH = ' + bn(val, C.dec));
        // Ratio bars
        var rH = 120;
        rect(130, 140, 100, 210, '#F1F5F9', '#CBD5E1', 10);
        rect(130, 350 - (1 - nb) * 180 - 20, 100, (1 - nb) * 180 + 20, '#F59E0B', null, 10);
        txt('অম্ল [HA]', 180, 376, 15, DARK);
        rect(270, 140, 100, 210, '#F1F5F9', '#CBD5E1', 10);
        rect(270, 350 - nb * 180 - 20, 100, nb * 180 + 20, TEAL, null, 10);
        txt('লবণ [A⁻]', 320, 376, 15, DARK);
        // pH Meter readout
        rect(430, 165, 220, 150, '#0F172A', '#334155', 16);
        txt('বাফার pH', 540, 200, 15, '#94A3B8');
        txt(bn(val, C.dec), 540, 250, 46, '#34D399');
        pill(val >= 7.2 && val <= 7.6 ? 'রক্তের মতো নিরাপদ pH!' : 'pH = pKa + log([লবণ]/[অম্ল])', 540, 352, '#E6F4F1', TEAL, 14);
        return;
      }

      if (slug.indexOf('organic-combustion') > -1) {
        header('জৈব যৌগের দহন ও CO₂ নিঃসরণ', resBadge);
        flame(230, 330, 34 + na * 38, t);
        rect(160, 330, 140, 24, '#334155', null, 6);
        txt('জ্বালানি (' + bn(a, 1) + ' mol)', 230, 382, 15, GRAY);
        arrow(305, 230, 405, 230, AMBER, 4);
        txt('O₂ সহ দহন', 355, 204, 14, AMBER);
        // CO2 cloud
        var nCO2 = Math.max(4, Math.round(6 + nb * 20));
        rect(425, 115, 230, 215, '#F8FAFC', '#94A3B8', 18);
        particles(440, 130, 200, 180, nCO2, '#64748B', t, 1.1);
        txt('CO₂: ' + bn(val, C.dec) + ' ' + C.unit, 540, 360, 18, DARK);
        return;
      }

      if (slug.indexOf('water-hardness') > -1) {
        header('পানির খরতা (Ca²⁺ ও Mg²⁺ আয়ন বনাম সাবানের ফেনা)', resBadge);
        var foam = Math.max(0.08, 1 - (na + nb) / 2);
        // Left soft water tube
        beaker(140, 135, 140, 205, 0.72, 'rgba(56,189,248,0.45)', 'মৃদু পানি (অনেক ফেনা)');
        for (var i = 0; i < 12; i++) circ(155 + (i * 27) % 110, 150 + (i % 3) * 14, 12, 'rgba(255,255,255,0.95)', '#CBD5E1', 1.5);
        // Right hard water tube
        beaker(440, 135, 140, 205, 0.72, 'rgba(148,163,184,0.45)', 'খর পানি (কম ফেনা)');
        particles(455, 210, 110, 115, Math.max(4, Math.round((na + nb) * 10)), '#64748B', t, 0.8);
        for (var j = 0; j < Math.round(foam * 10); j++) circ(460 + (j * 25) % 100, 168 + (j % 2) * 10, 9, '#FFFFFF', '#CBD5E1', 1.5);
        pill('আয়ন বেশি হলে সাবানে ফেনা কম হয়!', 360, 398, '#EFF6FF', BLUE, 15);
        return;
      }

      if (slug.indexOf('titration') > -1) {
        header('টাইট্রেশন: ব্যুরেট থেকে ক্ষার যোগ', resBadge);
        // Burette
        rect(332, 74, 56, 155, '#E0F2FE', '#475569', 6);
        rect(336, 90 + nb * 95, 48, 136 - nb * 95, '#38BDF8', null, 4);
        line(360, 229, 360, 265, '#475569', 5);
        // Falling drop
        circ(360, 272 + ((t * 85) % 52), 7, '#0EA5E9');
        // Conical flask
        var col = nb > 0.55 ? '#86EFAC' : (nb > 0.45 ? '#FDE047' : '#FBCFE8');
        beaker(265, 305, 190, 95, 0.62, col, 'অম্ল + নির্দেশক দ্রবণ');
        pill(nb > 0.55 ? 'ক্ষারীয় (সবুজ)' : (nb > 0.45 ? 'প্রশমন বিন্দু!' : 'অম্লীয় (গোলাপি)'), 560, 220, '#F8FAFC', DARK, 15);
        return;
      }

      if (slug.indexOf('electrolysis') > -1) {
        header('তড়িৎ বিশ্লেষণ ও ধাতু প্রলেপ (ফ্যারাডের সূত্র)', resBadge);
        beaker(210, 140, 300, 235, 0.78, 'rgba(56,189,248,0.45)', 'CuSO₄ দ্রবণ');
        rect(270, 95, 24, 215, '#94A3B8', '#475569', 4);
        // Growing copper layer on cathode
        rect(266 - na * 6, 165, 32 + na * 12, 145, 'rgba(217,119,6,0.85)', '#92400E', 4);
        rect(426, 95, 24, 215, '#B45309', '#78350F', 4);
        particles(295, 175, 130, 145, Math.max(4, Math.round(na * 18)), '#F59E0B', t, 1 + na * 1.6);
        txt('ক্যাথোড (−)', 282, 78, 14, DARK); txt('অ্যানোড (+)', 438, 78, 14, DARK);
        pill('জমা তামা: ' + bn(val, C.dec) + ' ' + C.unit, 360, 412, '#FFFBEB', AMBER, 15);
        return;
      }

      if (slug.indexOf('gas-volume') > -1) {
        header('আদর্শ গ্যাসের আয়তন (পিস্টন সিলিন্ডার)', resBadge);
        var py = 105 + (1 - Math.min(1, val / 120)) * 155;
        rect(240, 95, 240, 290, '#F0F9FF', '#475569', 8);
        rect(236, py, 248, 28, '#64748B', '#334155', 5);
        line(360, py, 360, 72, '#475569', 10);
        particles(258, py + 42, 204, 330 - py, Math.max(6, Math.round(8 + na * 24)), TEAL, t, 0.8 + nb * 2.2);
        txt('আয়তন = ' + bn(val, C.dec) + ' ' + C.unit, 360, 412, 16, TEAL);
        return;
      }

      if (slug.indexOf('equilibrium') > -1) {
        header('রাসায়নিক সাম্যাবস্থা (বিক্রিয়ক ⇌ উৎপাদ)', resBadge);
        beaker(110, 155, 190, 210, Math.max(0.2, 0.8 - nb * 0.45), 'rgba(251,146,60,0.6)', 'বিক্রিয়ক (A)');
        beaker(420, 155, 190, 210, Math.min(0.92, 0.2 + nb * 0.65), 'rgba(34,197,94,0.65)', 'উৎপাদ (B)');
        arrow(315, 225, 405, 225, TEAL, 4);
        arrow(405, 275, 315, 275, AMBER, 4);
        txt('সম্মুখ', 360, 204, 14, TEAL); txt('পশ্চাৎ', 360, 296, 14, AMBER);
        return;
      }

      if (slug.indexOf('redox') > -1) {
        header('জারণ-বিজারণ ও ইলেকট্রন স্থানান্তর', resBadge);
        circ(210, 235, 76, '#FEE2E2', RED, 3);
        txt('জারণ', 210, 224, 22, RED); txt('e⁻ ত্যাগ করে', 210, 252, 13, '#991B1B');
        circ(510, 235, 76, '#DBEAFE', BLUE, 3);
        txt('বিজারণ', 510, 224, 22, BLUE); txt('e⁻ গ্রহণ করে', 510, 252, 13, '#1E40AF');
        var ne = Math.max(2, Math.round(na * 5 + 2));
        for (var i = 0; i < ne; i++) {
          var ex = 295 + ((t * 95 + i * (135 / ne)) % 130);
          var ey = 235 + Math.sin(t * 5 + i) * 26;
          circ(ex, ey, 11, '#FDE047', '#B45309', 2);
          txt('e⁻', ex, ey, 10, '#78350F');
        }
        return;
      }

      if (slug.indexOf('periodic') > -1) {
        header('পর্যায় সারণি: পারমাণবিক ব্যাসার্ধের পরিবর্তন', resBadge);
        var rad = 34 + (na * 64) - (nb * 24);
        rad = Math.max(24, Math.min(108, rad));
        var shells = Math.max(1, Math.round(a));
        for (var s = 1; s <= shells; s++) {
          circ(360, 240, (rad * s) / shells, null, 'rgba(15,118,110,0.45)', 2);
          var ea = t * (1.8 - s * 0.2) + s * 1.4;
          circ(360 + Math.cos(ea) * (rad * s) / shells, 240 + Math.sin(ea) * (rad * s) / shells, 6, AMBER);
        }
        circ(360, 240, 14, RED);
        txt('+', 360, 240, 15, '#FFFFFF');
        pill('ব্যাসার্ধ ≈ ' + bn(val, C.dec) + ' ' + C.unit + ' | কক্ষপথ: ' + bn(shells, 0), 360, 398, '#EFF6FF', BLUE, 15);
        return;
      }

      if (slug.indexOf('half-life') > -1) {
        header('তেজস্ক্রিয় ক্ষয় ও অর্ধায়ু (N = N₀ / 2ⁿ)', resBadge);
        var leftCount = Math.max(1, Math.round(24 * Math.pow(0.5, nb * 3)));
        gridCells(145, 115, 6, 4, 58, 12, leftCount, RED, '#E2E8F0');
        pill('অক্ষত: লাল (' + bn(leftCount, 0) + '/২৪)  |  ক্ষয়প্রাপ্ত: ধূসর', 360, 405, '#FEF2F2', RED, 15);
        return;
      }

      // ---- 2. BIOLOGY ----
      if (slug.indexOf('photosynthesis') > -1 || slug.indexOf('transpiration') > -1) {
        var isPhoto = slug.indexOf('photo') > -1;
        header(isPhoto ? 'সালোকসংশ্লেষণ: আলো + CO₂ → গ্লুকোজ + O₂' : 'উদ্ভিদের প্রস্বেদন (পানি বাষ্পীভবন)', resBadge);
        sun(595, 125, 36, t, na);
        plant(330, 345, 1.35, t);
        if (isPhoto) {
          particles(110, 140, 150, 140, Math.max(2, Math.round(nb * 14)), '#64748B', t, 0.8);
          txt('CO₂ প্রবেশ', 180, 120, 15, GRAY);
          particles(410, 130, 130, 140, Math.max(2, Math.round(val / 3)), '#22C55E', t + 2, 1.2);
          txt('O₂ নির্গমন', 475, 115, 15, GREEN);
        } else {
          particles(260, 100, 180, 130, Math.max(3, Math.round(val / 2)), '#38BDF8', t, 1.1);
          txt('জলীয় বাষ্প ↑', 350, 92, 15, BLUE);
        }
        pill(resBadge, 360, 412, '#F0FDF4', GREEN, 15);
        return;
      }

      if (slug.indexOf('enzyme') > -1) {
        header('এনজাইমের কার্যকারিতা বনাম তাপমাত্রা', resBadge);
        axes(110, 355, 510, 250, 'তাপমাত্রা (°C)', 'কার্যকারিতা');
        // Optimum highlight band
        rect(315, 110, 95, 245, 'rgba(34,197,94,0.12)');
        txt('সর্বোত্তম', 362, 126, 13, GREEN);
        // Denature warning band
        rect(495, 110, 125, 245, 'rgba(220,38,38,0.08)');
        txt('বিকৃতি অঞ্চল!', 558, 126, 13, RED);
        curve(110, 355, 510, 250, function (u) {
          var temp = C.varA.min + (C.varA.max - C.varA.min) * u;
          var eff = Math.exp(-Math.pow((temp - 37) / 16, 2));
          return 355 - eff * 225;
        }, AMBER, 4);
        var curEff = Math.exp(-Math.pow((a - 37) / 16, 2));
        circ(110 + na * 510, 355 - curEff * 225, 10, RED, '#FFFFFF', 2.5);
        return;
      }

      if (slug.indexOf('cardiac') > -1) {
        header('হৃৎপিণ্ডের আউটপুট (CO = HR × SV)', resBadge);
        var bpm = 0.8 + na * 2.2;
        var pu = 1 + Math.pow(Math.max(0, Math.sin(t * bpm * Math.PI)), 6) * (0.12 + nb * 0.08);
        ctx.save(); ctx.translate(360, 235); ctx.scale(pu, pu);
        ctx.fillStyle = RED;
        ctx.beginPath();
        ctx.moveTo(0, 95); ctx.bezierCurveTo(-135, 10, -85, -95, -34, -95);
        ctx.bezierCurveTo(-10, -95, 0, -72, 0, -54);
        ctx.bezierCurveTo(0, -72, 10, -95, 34, -95);
        ctx.bezierCurveTo(85, -95, 135, 10, 0, 95); ctx.fill();
        ctx.restore();
        pill('স্পন্দন: ' + bn(a, 0) + ' / মিনিট', 200, 392, '#FEF2F2', RED, 15);
        pill('আউটপুট: ' + bn(val, C.dec) + ' ' + C.unit, 520, 392, '#E6F4F1', TEAL, 15);
        return;
      }

      if (slug.indexOf('bmi') > -1) {
        header('BMI স্কেল ও স্বাস্থ্যকর ওজন', 'BMI = ' + bn(val, 1));
        var bx = 90, bw = 540, by = 185, bh = 58;
        var segs = [
          { w: 0.25, c: '#38BDF8', t: 'কম (<১৮.৫)' },
          { w: 0.3, c: '#22C55E', t: 'স্বাভাবিক (১৮.৫–২৪.৯)' },
          { w: 0.22, c: '#F59E0B', t: 'অতিরিক্ত (২৫–২৯.৯)' },
          { w: 0.23, c: '#EF4444', t: 'স্থূলতা (৩০+)' }
        ];
        var sx = bx;
        segs.forEach(function (s) {
          rect(sx, by, bw * s.w, bh, s.c);
          txt(s.t, sx + (bw * s.w) / 2, by + bh + 24, 13, DARK, 'center', '600');
          sx += bw * s.w;
        });
        var pos = Math.max(0, Math.min(1, (val - 12) / 28));
        var px = bx + pos * bw;
        arrow(px, by - 40, px, by - 6, DARK, 4);
        pill('BMI ' + bn(val, 1), Math.max(bx + 48, Math.min(bx + bw - 48, px)), by - 60, DARK, '#FFFFFF', 16);
        return;
      }

      if (slug.indexOf('bacteria') > -1 || slug.indexOf('cell-division') > -1) {
        header(slug.indexOf('bacteria') > -1 ? 'ব্যাকটেরিয়ার সূচকীয় বৃদ্ধি' : 'মাইটোসিস কোষ বিভাজন', resBadge);
        var n = Math.min(28, Math.max(2, Math.round(2 + (na + nb) * 13)));
        for (var i = 0; i < n; i++) {
          var cx = 125 + (i % 7) * 78 + Math.sin(t * 2 + i) * 4;
          var cy = 125 + Math.floor(i / 7) * 68 + Math.cos(t * 2 + i) * 3;
          circ(cx, cy, 24, i % 2 ? '#86EFAC' : '#7DD3FC', TEAL, 2.5);
          circ(cx, cy, 7, '#0F766E');
        }
        return;
      }

      if (slug.indexOf('osmosis') > -1) {
        header('অসমোসিস ও অর্ধভেদ্য ঝিল্লি দিয়ে পানি চলাচল', resBadge);
        beaker(140, 115, 440, 240, 0.78, 'rgba(186,230,253,0.6)', '');
        line(360, 115, 360, 355, DARK, 5);
        txt('অর্ধভেদ্য ঝিল্লি', 360, 96, 14, DARK);
        particles(158, 170, 185, 165, 6, AMBER, t, 0.7);
        particles(378, 170, 185, 165, Math.max(8, Math.round(10 + na * 16)), AMBER, t, 0.7);
        arrow(280, 250, 435, 250, BLUE, 5);
        pill('পানি কম ঘনত্ব থেকে বেশি ঘনত্বের দিকে যায় →', 360, 405, '#EFF6FF', BLUE, 15);
        return;
      }

      if (slug.indexOf('food-chain') > -1) {
        header('খাদ্যশৃঙ্খলে শক্তির পিরামিড (১০% নিয়ম)', resBadge);
        var lv = ['উৎপাদক (ধান/গাছ)', 'তৃণভোজী (পোকা)', 'মাংসাশী (ব্যাঙ)', 'শীর্ষ খাদক (সাপ)'];
        var colors = ['#16A34A', '#65A30D', '#EA580C', '#DC2626'];
        var curLv = Math.max(1, Math.min(4, Math.round(b)));
        lv.forEach(function (s, i) {
          var w = 480 - i * 95;
          var active = (i + 1) === curLv;
          rect(360 - w / 2, 315 - i * 62, w, 52, colors[i], active ? '#16201D' : null, 8);
          txt(s, 360, 341 - i * 62, 16, '#FFFFFF');
        });
        pill('নির্বাচিত স্তর: ' + bn(curLv, 0) + ' | শক্তি: ' + bn(val, C.dec) + ' ' + C.unit, 360, 405, '#F0FDF4', GREEN, 15);
        return;
      }

      if (slug.indexOf('dna') > -1) {
        header('DNA অনুলিপি (PCR চক্র: N = N₀ × 2ⁿ)', resBadge);
        for (var i = 0; i <= 22; i++) {
          var y = 85 + i * 13;
          var x1 = 360 + Math.sin(i * 0.52 + t * 2) * 95;
          var x2 = 360 - Math.sin(i * 0.52 + t * 2) * 95;
          line(x1, y, x2, y, '#CBD5E1', 3);
          circ(x1, y, 7, TEAL); circ(x2, y, 7, AMBER);
        }
        return;
      }

      // ---- 3. MATH (FIXED PROBABILITY, QUADRATIC, LINE SLOPE!) ----
      if (slug.indexOf('probability') > -1) {
        var total = Math.max(1, Math.round(b));
        var reds = Math.min(total, Math.max(0, Math.round(a)));
        var pFrac = reds / total;
        var pPct = pFrac * 100;
        header('সম্ভাবনা: ব্যাগে লাল ও নীল মার্বেল', 'P = ' + bn(pPct, 1) + '%');
        // Draw clean bag container
        rect(140, 105, 440, 260, '#F8FAFC', '#64748B', 28);
        var cols = Math.min(10, Math.max(5, Math.ceil(Math.sqrt(total * 1.5))));
        var stepX = 390 / cols, rows = Math.ceil(total / cols);
        var stepY = Math.min(48, 220 / Math.max(1, rows));
        for (var i = 0; i < total; i++) {
          var mx = 170 + (i % cols) * stepX + (Math.sin(t * 2 + i) * 1.5);
          var my = 335 - Math.floor(i / cols) * stepY;
          circ(mx, my, Math.min(17, stepX * 0.38), i < reds ? RED : BLUE, '#FFFFFF', 2);
        }
        pill('লাল: ' + bn(reds, 0) + 'টি  |  মোট: ' + bn(total, 0) + 'টি  |  সম্ভাবনা: ' + bn(pFrac, 2) + ' (' + bn(pPct, 1) + '%)', 360, 405, '#EFF6FF', BLUE, 15);
        return;
      }

      if (slug.indexOf('line-slope') > -1) {
        header('সরলরেখার সমীকরণ (y = mx + c, c = ২০)', resBadge);
        axes(95, 355, 550, 260, 'দূরত্ব x (কিমি)', 'মোট ভাড়া y (টাকা)');
        var xMax = C.varB.max, yMax = Math.max(200, C.varA.max * xMax + 20);
        function gx(x) { return 95 + (x / xMax) * 530; }
        function gy(y) { return 355 - Math.min(1, y / yMax) * 245; }
        // line y = a*x + 20
        line(gx(0), gy(20), gx(xMax), gy(a * xMax + 20), TEAL, 4);
        // dashed guides to current point
        ctx.save(); ctx.setLineDash([5, 5]);
        line(gx(b), 355, gx(b), gy(val), AMBER, 2);
        line(95, gy(val), gx(b), gy(val), AMBER, 2);
        ctx.restore();
        circ(gx(0), gy(20), 6, BLUE);
        txt('(০, ২০)', gx(0) + 34, gy(20) - 12, 12, BLUE);
        circ(gx(b), gy(val), 9, AMBER, '#FFFFFF', 2.5);
        pill('ভাড়া = ' + bn(a, 1) + '×' + bn(b, 1) + ' + ২০ = ' + bn(val, 0) + ' টাকা', 380, 96, '#E6F4F1', TEAL, 15);
        return;
      }

      if (slug.indexOf('quadratic') > -1) {
        header('দ্বিঘাত ফাংশন ও বাগানের সর্বোচ্চ ক্ষেত্রফল', resBadge);
        // Left: live proportional garden rectangle
        var widthG = Math.max(1, (b - 2 * a) / 2);
        var rw = Math.max(26, Math.min(180, a * 4.2));
        var rh = Math.max(20, Math.min(170, widthG * 4.2));
        rect(155 - rw / 2, 235 - rh / 2, rw, rh, 'rgba(34,197,94,0.28)', GREEN, 6);
        txt('বাগান', 155, 235, 16, GREEN);
        txt('দৈর্ঘ্য ' + bn(a, 1), 155, 235 + rh / 2 + 18, 13, DARK);
        // Right: downward-opening parabola!
        axes(315, 355, 345, 240, 'দৈর্ঘ্য (L)', 'ক্ষেত্রফল');
        var maxA = (b * b) / 16 || 100;
        curve(315, 355, 345, 240, function (u) {
          var L = u * (b / 2);
          var area = L * Math.max(0, b / 2 - L);
          return 355 - (area / Math.max(1, maxA)) * 215;
        }, PURPLE, 4);
        var curU = Math.max(0, Math.min(1, a / Math.max(1, b / 2)));
        circ(315 + curU * 345, 355 - (Math.max(0, val) / Math.max(1, maxA)) * 215, 9, AMBER, '#FFFFFF', 2);
        circ(315 + 0.5 * 345, 355 - 215, 7, GREEN);
        txt('শীর্ষ (সর্বোচ্চ!)', 315 + 0.5 * 345, 122, 13, GREEN);
        return;
      }

      if (slug.indexOf('trig-height') > -1) {
        header('ত্রিকোণমিতিক অনুপাত ও উচ্চতা (h = d × tan θ)', resBadge);
        var base = 140 + na * 240;
        var topY = Math.max(100, 355 - Math.min(240, val * 5));
        rect(140 + base, topY, 64, 355 - topY, '#CBD5E1', '#475569', 4);
        line(140, 355, 140 + base, 355, DARK, 3.5);
        line(140, 355, 140 + base, topY, TEAL, 4);
        ctx.strokeStyle = AMBER; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(140, 355, 42, -Math.atan2(355 - topY, base), 0); ctx.stroke();
        txt('θ=' + bn(b, 0) + '°', 205, 340, 14, AMBER);
        txt('d=' + bn(a, 0) + ' মি', 140 + base / 2, 378, 14, DARK);
        txt('h', 140 + base + 32, (355 + topY) / 2, 18, DARK);
        return;
      }

      if (slug.indexOf('pythagoras') > -1) {
        header('পিথাগোরাসের উপপাদ্য (c = √(a² + b²))', resBadge);
        var legA = 60 + na * 150, legB = 80 + nb * 230;
        var ox = 180, oy = 355;
        line(ox, oy, ox, oy - legA, TEAL, 5);
        line(ox, oy, ox + legB, oy, BLUE, 5);
        line(ox, oy - legA, ox + legB, oy, RED, 5);
        rect(ox, oy - 24, 24, 24, null, GRAY);
        txt('উচ্চতা a=' + bn(a, 1), ox - 56, oy - legA / 2, 14, TEAL);
        txt('ভূমি b=' + bn(b, 1), ox + legB / 2, oy + 22, 14, BLUE);
        txt('মই c=' + bn(val, C.dec), ox + legB / 2 + 24, oy - legA / 2 - 14, 16, RED);
        return;
      }

      if (slug.indexOf('circle-sector') > -1) {
        header('বৃত্তকলার ক্ষেত্রফল (A = (θ/360) × πr²)', resBadge);
        var r = 60 + na * 75;
        circ(360, 240, r, '#E0F2FE', BLUE, 3);
        ctx.fillStyle = 'rgba(245,158,11,0.72)';
        ctx.beginPath(); ctx.moveTo(360, 240);
        ctx.arc(360, 240, r, -Math.PI / 2, -Math.PI / 2 + nb * Math.PI * 2);
        ctx.closePath(); ctx.fill();
        txt('কোণ: ' + bn(b, 0) + '°', 360, 398, 16, AMBER);
        return;
      }

      // ---- 4. ICT ----
      if (slug.indexOf('binary-value') > -1) {
        header('৮-বিট বাইনারি থেকে দশমিক ও হেক্সাডেসিমাল', 'দশমিক: ' + bn(Math.round(val), 0));
        var hi = Math.round(a), lo = Math.round(b);
        var dec = hi * 16 + lo;
        var weights = [128, 64, 32, 16, 8, 4, 2, 1];
        for (var i = 0; i < 8; i++) {
          var gap = i >= 4 ? 26 : 0;
          var x = 62 + i * 72 + gap;
          var on = (dec >> (7 - i)) & 1;
          rect(x, 155, 62, 78, on ? TEAL : '#F1F5F9', on ? '#0B5D56' : '#CBD5E1', 12);
          txt(on ? '১' : '০', x + 31, 194, 30, on ? '#FFFFFF' : GRAY);
          txt(bn(weights[i], 0), x + 31, 134, 14, on ? TEAL : GRAY);
          txt(on ? 'চালু' : 'বন্ধ', x + 31, 254, 12, on ? TEAL : GRAY);
        }
        rect(62, 285, 278, 40, '#F0FDF4', '#86EFAC', 10);
        txt('উচ্চ নিবল: ' + hi.toString(2).padStart(4, '0') + ' (' + hi.toString(16).toUpperCase() + '₁₆)', 201, 305, 15, GREEN);
        rect(376, 285, 278, 40, '#EFF6FF', '#93C5FD', 10);
        txt('নিম্ন নিবল: ' + lo.toString(2).padStart(4, '0') + ' (' + lo.toString(16).toUpperCase() + '₁₆)', 515, 305, 15, BLUE);
        pill('দশমিক = ' + bn(hi, 0) + '×১৬ + ' + bn(lo, 0) + ' = ' + bn(dec, 0) + '  |  Hex: ' + dec.toString(16).toUpperCase().padStart(2, '0') + '₁₆', 360, 385, '#16201D', '#FFFFFF', 16);
        return;
      }

      if (slug.indexOf('rgb') > -1) {
        header('RGB রঙের মিশ্রণ ও হেক্স কোড', resBadge);
        var rC = Math.round(a), gC = Math.round(b), bC = 128;
        circ(285, 210, 95, 'rgba(' + rC + ',0,0,0.85)');
        circ(435, 210, 95, 'rgba(0,' + gC + ',0,0.85)');
        circ(360, 290, 95, 'rgba(0,0,' + bC + ',0.85)');
        rect(545, 130, 120, 120, 'rgb(' + rC + ',' + gC + ',' + bC + ')', '#334155', 16);
        txt('মিশ্রিত রঙ', 605, 272, 14, DARK);
        return;
      }

      if (slug.indexOf('logic-gate') > -1 || slug.indexOf('boolean') > -1) {
        header('লজিক গেট ও আউটপুট বাল্ব', resBadge);
        var onA = na > 0.5, onB = nb > 0.5, outOn = val >= 1;
        circ(165, 180, 42, onA ? '#FDE047' : '#F1F5F9', DARK, 3);
        txt('A=' + (onA ? '১' : '০'), 165, 180, 20, DARK);
        circ(165, 295, 42, onB ? '#FDE047' : '#F1F5F9', DARK, 3);
        txt('B=' + (onB ? '১' : '০'), 165, 295, 20, DARK);
        line(207, 180, 305, 215, onA ? AMBER : GRAY, 4);
        line(207, 295, 305, 260, onB ? AMBER : GRAY, 4);
        rect(305, 180, 130, 115, '#E6F4F1', TEAL, 16);
        txt('গেট', 370, 237, 24, TEAL);
        line(435, 237, 520, 237, outOn ? GREEN : GRAY, 4);
        if (outOn) circ(565, 237, 62, 'rgba(250,204,21,0.32)');
        circ(565, 237, 42, outOn ? '#FACC15' : '#E2E8F0', DARK, 3);
        txt(outOn ? 'চালু (১)' : 'বন্ধ (০)', 565, 305, 16, outOn ? GREEN : GRAY);
        return;
      }

      // ---- 5. AGRICULTURE ----
      if (slug.indexOf('pond-oxygen') > -1 || slug.indexOf('fish') > -1) {
        header('পুকুরে মাছ চাষ ও অক্সিজেন ব্যবস্থাপনা', resBadge);
        rect(70, 155, 580, 225, '#BAE6FD', '#0284C7', 16);
        particles(90, 185, 540, 175, Math.max(4, Math.round(val * 2)), 'rgba(255,255,255,0.85)', t, 1.1);
        var nf = Math.max(2, Math.round(2 + na * 6));
        for (var i = 0; i < nf; i++) {
          fish(120 + ((i * 93 + t * 28) % 480), 210 + (i % 3) * 58, 0.78, i % 2 ? '#EA580C' : '#0F766E');
        }
        return;
      }

      if (slug.indexOf('cattle') > -1 || slug.indexOf('milk') > -1) {
        header(slug.indexOf('milk') > -1 ? 'গাভীর দৈনিক দুধ উৎপাদন' : 'গবাদিপশুর দৈনিক খাদ্য হিসাব', resBadge);
        cow(315, 230, 1.1);
        if (slug.indexOf('milk') > -1) {
          beaker(515, 220, 100, 130, 0.25 + nb * 0.65, '#F8FAFC', 'দুধ (লিটার)');
        }
        pill(resBadge, 360, 405, '#F0FDF4', GREEN, 16);
        return;
      }

      if (slug.indexOf('fertilizer') > -1 || slug.indexOf('seed') > -1 || slug.indexOf('yield') > -1 || slug.indexOf('compost') > -1) {
        header(C.resultName + ' হিসাব', resBadge);
        rect(70, 270, 580, 110, '#BBF7D0', '#16A34A', 12);
        for (var i = 0; i < 6; i++) plant(125 + i * 92, 315, 0.55, t);
        rect(540, 105, 110, 130, '#FEF3C7', '#D97706', 14);
        txt(slug.indexOf('seed') > -1 ? 'বীজ' : slug.indexOf('compost') > -1 ? 'কম্পোস্ট' : 'সার', 595, 155, 22, AMBER);
        txt(bn(val, C.dec), 595, 195, 22, DARK);
        return;
      }

      // ---- 6. GENERAL CLEAN UPGRADED VISUALIZATION (FOR REMAINING TOPICS) ----
      header(document.title.split('—')[0].trim() || C.resultName, resBadge);
      if (slug.indexOf('population') > -1 || slug.indexOf('exponent') > -1 || slug.indexOf('algorithm') > -1 || slug.indexOf('download') > -1 || slug.indexOf('loop') > -1 || slug.indexOf('compound') > -1 || slug.indexOf('profit') > -1) {
        axes(95, 355, 550, 240, C.varA.name, C.resultName);
        curve(95, 355, 550, 240, function (u) {
          return 355 - Math.pow(u, 1.5 + na * 0.8) * 215;
        }, TEAL, 4);
        circ(95 + nb * 550, 355 - Math.pow(nb, 1.5 + na * 0.8) * 215, 9, AMBER, '#FFFFFF', 2.5);
        pill(resBadge, 360, 412, '#E6F4F1', TEAL, 15);
        return;
      }
      if (slug.indexOf('arithmetic') > -1 || slug.indexOf('geometric') > -1 || slug.indexOf('mean') > -1 || slug.indexOf('permutation') > -1) {
        for (var i = 0; i < 6; i++) {
          var bh = slug.indexOf('geometric') > -1 ? Math.min(220, 24 * Math.pow(1.45, i) * (0.4 + na * 0.7)) : Math.min(220, 38 + i * (22 + na * 24));
          rect(105 + i * 88, 355 - bh, 62, bh, i % 2 ? AMBER : TEAL, null, 8);
          txt(bn(i + 1, 0), 136 + i * 88, 375, 14, GRAY);
        }
        line(80, 355, 650, 355, '#64748B', 2.5);
        return;
      }
      if (slug.indexOf('vector') > -1) {
        arrow(160, 325, 160 + na * 260, 325, TEAL, 5);
        arrow(160 + na * 260, 325, 160 + na * 260, 325 - nb * 200, BLUE, 5);
        arrow(160, 325, 160 + na * 260, 325 - nb * 200, RED, 5);
        pill('লব্ধি: ' + bn(val, C.dec) + ' ' + C.unit, 520, 120, '#FEF2F2', RED, 16);
        return;
      }
      if (slug.indexOf('coordinate') > -1) {
        axes(95, 355, 550, 240, 'পূর্ব (x)', 'উত্তর (y)');
        var px = 140 + na * 360, py = 320 - nb * 190;
        line(140, 320, px, 320, TEAL, 3); line(px, 320, px, py, BLUE, 3); line(140, 320, px, py, RED, 4);
        circ(140, 320, 7, TEAL); circ(px, py, 9, RED, '#FFFFFF', 2);
        txt('দূরত্ব = ' + bn(val, C.dec), (140 + px) / 2 - 20, (320 + py) / 2 - 18, 15, RED);
        return;
      }
      if (slug.indexOf('cylinder') > -1) {
        var cw = 120 + na * 140, ch = 100 + nb * 130;
        var cx = 360 - cw / 2, cy = 240 - ch / 2;
        rect(cx, cy, cw, ch, 'rgba(56,189,248,0.45)', BLUE, 6);
        ctx.fillStyle = '#BAE6FD'; ctx.strokeStyle = BLUE; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.ellipse(360, cy, cw / 2, 22, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(360, cy + ch, cw / 2, 22, 0, 0, Math.PI); ctx.stroke();
        pill('আয়তন: ' + bn(val, C.dec) + ' ' + C.unit, 360, 405, '#EFF6FF', BLUE, 15);
        return;
      }

      if (slug.indexOf('lung') > -1) {
        header('ফুসফুসের বায়ু ধারণক্ষমতা', resBadge);
        var exp = 0.85 + 0.15 * Math.sin(t * 1.8) + nb * 0.08;
        ctx.save(); ctx.translate(360, 240); ctx.scale(exp, exp);
        ctx.fillStyle = '#FBCFE8'; ctx.strokeStyle = '#DB2777'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.ellipse(-70, 0, 62, 100, -0.18, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(70, 0, 62, 100, 0.18, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.restore();
        line(360, 88, 360, 178, '#64748B', 14);
        pill('বায়ু ধারণক্ষমতা: ' + bn(val, C.dec) + ' ' + C.unit, 360, 405, '#FDF2F8', '#DB2777', 15);
        return;
      }
      if (slug.indexOf('kidney') > -1) {
        header('কিডনির রক্ত পরিস্রাবণ (GFR)', resBadge);
        ctx.fillStyle = '#B91C1C'; ctx.beginPath(); ctx.ellipse(320, 240, 90, 128, 0.3, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.ellipse(378, 240, 44, 72, 0.3, 0, Math.PI * 2); ctx.fill();
        particles(150, 150, 110, 180, Math.max(5, Math.round(6 + na * 10)), RED, t, 1 + na * 0.8);
        arrow(265, 240, 480, 240, TEAL, 5);
        pill('পরিস্রাবণ হার: ' + bn(val, C.dec) + ' ' + C.unit, 360, 405, '#FEF2F2', RED, 15);
        return;
      }
      if (slug.indexOf('eye-lens') > -1) {
        header('চোখের লেন্স ও প্রতিবিম্ব ফোকাস', resBadge);
        ctx.strokeStyle = DARK; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(370, 235, 220, 115, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = 'rgba(56,189,248,0.45)'; ctx.strokeStyle = BLUE; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.ellipse(275, 235, 22, 68, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        var fx = 420 + nb * 155;
        line(70, 185, 275, 195, AMBER, 3.5); line(275, 195, fx, 235, AMBER, 3.5);
        line(70, 285, 275, 275, AMBER, 3.5); line(275, 275, fx, 235, AMBER, 3.5);
        circ(fx, 235, 8, RED);
        txt('ফোকাস বিন্দু', fx, 265, 13, RED);
        return;
      }
      if (slug.indexOf('respiration') > -1) {
        header('কোষীয় শ্বসন ও ATP শক্তি উৎপাদন', resBadge);
        ctx.fillStyle = '#FFEDD5'; ctx.strokeStyle = AMBER; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.ellipse(300, 235, 150, 92, 0.25, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        curve(165, 315, 270, 160, function (u) { return 235 + Math.sin(u * 20 + t * 3) * 34; }, '#EA580C', 4);
        pill('ATP: ' + bn(val, C.dec) + ' ' + C.unit, 545, 235, '#FFFBEB', AMBER, 19);
        return;
      }
      if (slug.indexOf('glucose') > -1) {
        header('রক্তে গ্লুকোজ ও ইনসুলিন নিয়ন্ত্রণ', resBadge);
        axes(95, 355, 550, 240, 'সময় (খাবারের পর)', 'গ্লুকোজ মাত্রা');
        rect(95, 230, 550, 62, 'rgba(34,197,94,0.12)');
        txt('স্বাভাবিক সীমা', 575, 261, 13, GREEN);
        curve(95, 355, 550, 240, function (u) {
          return 295 - Math.sin(u * Math.PI) * (70 + na * 145) * (1 - nb * 0.35);
        }, RED, 4);
        return;
      }
      if (slug.indexOf('pixel') > -1) {
        header('পিক্সেল গ্রিড ও মেগাপিক্সেল রেজোলিউশন', resBadge);
        gridCells(145, 108, 8, 5, 48, 6, Math.max(4, Math.round(6 + (na + nb) * 17)), PURPLE, '#F1F5F9');
        pill('রেজোলিউশন: ' + bn(val, C.dec) + ' ' + C.unit, 360, 405, '#F5F3FF', PURPLE, 15);
        return;
      }
      if (slug.indexOf('database') > -1 || slug.indexOf('spreadsheet') > -1) {
        var isDb = slug.indexOf('database') > -1;
        header(isDb ? 'ডেটাবেজ টেবিল (সারি = রেকর্ড)' : 'স্প্রেডশিট হিসাব (সারি ও কলাম)', resBadge);
        for (var r = 0; r < 5; r++) for (var c = 0; c < 4; c++) {
          rect(130 + c * 116, 108 + r * 52, 108, 44, r === 0 ? TEAL : (r % 2 ? '#F0FDF4' : '#FFFFFF'), '#CBD5E1', 6);
          txt(r === 0 ? ['নাম', 'বিষয়', 'নম্বর', 'মোট'][c] : bn(r * 10 + c, 0), 184 + c * 116, 130 + r * 52, 14, r === 0 ? '#FFFFFF' : DARK);
        }
        return;
      }
      if (slug.indexOf('caesar') > -1) {
        header('সিজার সাইফার এনক্রিপশন (অক্ষর সরানো)', resBadge);
        var shift = Math.round(b);
        var alpha = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
        for (var i = 0; i < 7; i++) {
          var ch = alpha[(Math.max(0, Math.round(a) - 1) + i) % 26];
          var enc = alpha[(Math.max(0, Math.round(a) - 1) + i + shift) % 26];
          rect(90 + i * 78, 135, 62, 62, '#F1F5F9', '#CBD5E1', 10);
          txt(ch, 121 + i * 78, 166, 24, DARK);
          arrow(121 + i * 78, 205, 121 + i * 78, 250, TEAL, 3);
          rect(90 + i * 78, 258, 62, 62, '#E6F4F1', TEAL, 10);
          txt(enc, 121 + i * 78, 289, 24, TEAL);
        }
        pill('শিফট = +' + bn(shift, 0) + ' ঘর', 360, 385, '#E6F4F1', TEAL, 16);
        return;
      }
      if (slug.indexOf('ip-hosts') > -1) {
        header('IP ঠিকানা ও ব্যবহারযোগ্য হোস্ট সংখ্যা', resBadge);
        circ(360, 235, 44, TEAL);
        txt('রাউটার', 360, 235, 14, '#FFFFFF');
        var nh = Math.min(10, Math.max(2, Math.round(a)));
        for (var i = 0; i < nh; i++) {
          var ang = (i / nh) * Math.PI * 2 + t * 0.25;
          var x = 360 + Math.cos(ang) * 185, y = 235 + Math.sin(ang) * 112;
          line(360, 235, x, y, '#CBD5E1', 2.5);
          rect(x - 32, y - 20, 64, 40, '#EFF6FF', BLUE, 8);
          txt('PC-' + bn(i + 1, 0), x, y, 12, BLUE);
        }
        return;
      }
      if (slug.indexOf('processor') > -1) {
        header('প্রসেসরের গতি ও কাজের সময়', resBadge);
        circ(360, 235, 108, '#F8FAFC', DARK, 4);
        line(360, 235, 360 + Math.cos(t * (1 + nb * 5) - Math.PI / 2) * 86, 235 + Math.sin(t * (1 + nb * 5) - Math.PI / 2) * 86, TEAL, 6);
        line(360, 235, 360 + Math.cos(t * 0.4 - Math.PI / 2) * 58, 235 + Math.sin(t * 0.4 - Math.PI / 2) * 58, DARK, 7);
        pill('সময়: ' + bn(val, C.dec) + ' ' + C.unit, 360, 398, '#EFF6FF', BLUE, 15);
        return;
      }
      if (slug.indexOf('memory-address') > -1) {
        header('মেমোরি ঠিকানা ও ইনডেক্সিং', resBadge);
        var sel = Math.min(7, Math.floor(na * 8));
        for (var i = 0; i < 8; i++) {
          rect(76 + i * 72, 175, 62, 74, i === sel ? AMBER : '#F1F5F9', i === sel ? '#92400E' : '#CBD5E1', 10);
          txt('[' + bn(i, 0) + ']', 107 + i * 72, 212, 18, i === sel ? '#FFFFFF' : DARK);
          txt('+' + bn(i * Math.round(b), 0), 107 + i * 72, 272, 13, GRAY);
        }
        pill(resBadge, 360, 360, '#FFFBEB', AMBER, 16);
        return;
      }
      if (slug.indexOf('bandwidth') > -1 || slug.indexOf('bit-byte') > -1) {
        if (slug.indexOf('bandwidth') > -1) {
          header('ব্যান্ডউইথ ভাগাভাগি (মোট ÷ ব্যবহারকারী)', resBadge);
          for (var i = 0; i < 3; i++) {
            rect(110, 125 + i * 78, 500, 48, '#EFF6FF', '#93C5FD', 12);
            particles(125, 149 + i * 78, 470, 6, Math.max(4, Math.round(12 - nb * 6)), BLUE, t + i, Math.max(0.4, 2.2 - nb * 1.4));
          }
          pill('প্রতি জনের গতি: ' + bn(val, C.dec) + ' ' + C.unit, 360, 398, '#EFF6FF', BLUE, 15);
        } else {
          header('বিট, বাইট ও মেগাবাইট রূপান্তর', resBadge);
          gridCells(150, 118, 8, 4, 46, 8, Math.max(4, Math.round(4 + na * 28)), TEAL, '#F1F5F9');
          pill('৮ বিট = ১ বাইট  |  মোট: ' + bn(val, C.dec) + ' ' + C.unit, 360, 405, '#E6F4F1', TEAL, 15);
        }
        return;
      }
      if (slug.indexOf('irrigation') > -1 || slug.indexOf('rainwater') > -1) {
        if (slug.indexOf('rain') > -1) {
          header('বৃষ্টির পানি সংরক্ষণ ও ট্যাংক ধারণক্ষমতা', resBadge);
          for (var i = 0; i < 20; i++) line(115 + i * 26, 76 + ((t * 160 + i * 37) % 120), 107 + i * 26, 102 + ((t * 160 + i * 37) % 120), '#38BDF8', 2.5);
          beaker(260, 195, 200, 165, 0.25 + nb * 0.65, 'rgba(56,189,248,0.65)', 'সংরক্ষিত পানি');
        } else {
          header('ফসলি জমিতে সেচের পানির হিসাব', resBadge);
          rect(80, 275, 560, 95, '#7DD3FC', '#0284C7', 10);
          for (var i = 0; i < 7; i++) plant(125 + i * 78, 305, 0.52, t);
        }
        return;
      }
      if (slug.indexOf('seedling') > -1) {
        header('চারার দূরত্ব ও জমিতে মোট চারা', resBadge);
        var cols = Math.max(3, Math.round(3 + (1 - na) * 5));
        for (var r = 0; r < 3; r++) for (var c = 0; c < cols; c++) plant(115 + c * (490 / Math.max(1, cols - 1)), 340 - r * 72, 0.44, t);
        return;
      }
      if (slug.indexOf('grain-moisture') > -1 || slug.indexOf('pesticide') > -1 || slug.indexOf('poultry') > -1) {
        header(C.resultName + ' হিসাব', resBadge);
        if (slug.indexOf('grain') > -1) {
          sun(585, 118, 36, t, na);
          ctx.fillStyle = '#FCD34D'; ctx.beginPath(); ctx.ellipse(325, 325, 225, 65, 0, Math.PI, 0); ctx.fill();
          particles(160, 210, 320, 90, 10, '#94A3B8', t, 1);
          pill('শুকানোর পর ওজন: ' + bn(val, C.dec) + ' ' + C.unit, 360, 405, '#FFFBEB', AMBER, 15);
        } else if (slug.indexOf('pesticide') > -1) {
          beaker(230, 125, 220, 210, 0.65, 'rgba(34,197,94,0.45)', 'স্প্রে দ্রবণ');
          particles(470, 140, 140, 120, 14, '#22C55E', t, 1);
        } else {
          for (var i = 0; i < 5; i++) {
            var px = 140 + i * 110;
            ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = '#64748B'; ctx.lineWidth = 2.5;
            ctx.beginPath(); ctx.ellipse(px, 255, 38, 28, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            circ(px + 34, 228, 16, '#FFFFFF', '#64748B'); circ(px + 48, 220, 6, RED);
            line(px - 8, 283, px - 8, 316, AMBER, 3.5); line(px + 12, 283, px + 12, 316, AMBER, 3.5);
          }
          line(70, 320, 650, 320, '#94A3B8', 4);
        }
        return;
      }

      // Polished clean proportional bar comparison fallback
      var hs = [40 + na * 185, 40 + nb * 185, 40 + Math.min(1, Math.abs(val) / (Math.abs((C.missions && C.missions[0] ? C.missions[0].target : val) * 1.5) + 1)) * 185];
      var labels = [C.varA.name + ' (' + C.varA.sym + ')', C.varB.name + ' (' + C.varB.sym + ')', C.resultName];
      var valsText = [bn(a, C.varA.dec), bn(b, C.varB.dec), bn(val, C.dec)];
      [TEAL, AMBER, BLUE].forEach(function (c, i) {
        var x = 125 + i * 185;
        rect(x, 345 - hs[i], 108, hs[i], c, null, 10);
        txt(valsText[i], x + 54, 345 - hs[i] - 18, 17, c);
        txt(labels[i].slice(0, 18), x + 54, 372, 13, DARK, 'center', '600');
      });
      line(80, 345, 645, 345, '#64748B', 2.5);
    }

    return { render: render, resize: resize };
  }

  window.SIM_LAB_VISUALS = { createEngine: createEngine };
})();
