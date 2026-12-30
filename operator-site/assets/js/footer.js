/* ==========================================================
   footer.js  |  the COMMON FOOTER, called into every page
   Every page has an empty  <div id="site-footer"></div>  that this file fills.
   ========================================================== */

function renderFooter() {
  const homePage = isSignedIn() ? 'dashboard.html' : 'login.html';
  const message = 'Public pages are built by Member 1.';

  document.getElementById('site-footer').innerHTML = `
    <footer class="footer">
      <div class="footer-grid">
        <div>
          <a class="logo" href="${homePage}" style="font-size:20px"><span><span class="go">Go</span><span class="dash">-</span>Khamar</span></a>
          <p class="muted" style="margin-top:8px;max-width:340px;font-size:14px">Dairy milk collection and cooperative payment system: fair prices, clear records.</p>
        </div>
        <div>
          <h4>Quick links</h4>
          <ul>
            <li><a href="#" data-action="toast" data-msg="${message}">Milk rates</a></li>
            <li><a href="#" data-action="toast" data-msg="${message}">Collection centers</a></li>
            <li><a href="#" data-action="toast" data-msg="${message}">How to join</a></li>
            <li><a href="#" data-action="toast" data-msg="${message}">Contact</a></li>
          </ul>
        </div>
        <div>
          <h4>Contact</h4>
          <ul><li>[Phone number]</li><li>[Email address]</li><li>[Office address]</li></ul>
        </div>
      </div>
      <div class="copy">
        <span>\u00A9 Go-Khamar. All rights reserved.</span>
        <span>Prototype with demo data. <button class="linklike" type="button" data-action="reset">Reset demo data</button></span>
      </div>
    </footer>`;
}

// "Reset demo data": throw away all changes and start again with the first demo data.
document.addEventListener('click', event => {
  if (!event.target.closest('[data-action="reset"]')) return;
  resetData();
  showMessageOnNextPage('Demo data reset.', 'info');
  window.location.reload();
});

renderFooter();
