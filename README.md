Go-Khamar | Collection Center Operator (Member 2) | one HTML file for each page

HOW TO OPEN
  Double-click login.html (or index.html).
  Sign in: type anything in both boxes (it is a prototype, so any input works).

THE PAGES (each page is its own .html file)
  login.html              universal sign in (public page)
  dashboard.html          Dashboard
  record-delivery.html    Record Delivery: live price, accept, reject popup
  deliveries.html         Deliveries: filters, totals, Download PDF
  stock.html              Center stock
  dispatch.html           Dispatch to buyers
  settings.html           Settings: profile and password
  payment-sheets.html     Payment sheets: weekly pay of each farmer, mark as paid
  reports.html            Collection report: day by day, Download PDF

HOW THE PAGES ARE CONNECTED
  Every page file has the same 3 parts:
    1. <div id="site-header"></div>   the common header (filled by header.js)
    2. <main> ... </main>             the content of THIS page
    3. <div id="site-footer"></div>   the common footer (filled by footer.js)
  Then the page loads the same shared scripts, and one script of its own.
  Links between pages are normal links, for example:  <a href="stock.html">

THE FILES, IN THE ORDER A PAGE LOADS THEM
  assets/css/style.css        the one stylesheet (colours, cards, tables, buttons)
  assets/js/helpers.js        small tools: dates, number formats, badges, messages
  assets/js/rules.js          business rules: price from fat %, stock, weeks, payment sheets
  assets/js/data.js           demo data and saving it in the browser
  assets/js/auth.js           sign in, sign out, page protection
  assets/js/header.js         the common header
  assets/js/footer.js         the common footer
  assets/js/pages/<page>.js   the code of one page only

HOW ONE PAGE WORKS (example: dashboard)
  dashboard.html  has empty boxes with ids, e.g. <div id="dash-stats"></div>
  dashboard.js    calculates the numbers and puts HTML into those boxes.

IN THE REAL PHP PROJECT
  header.js / footer.js become includes/header.php and includes/footer.php,
  data.js becomes MySQL tables, rules.js becomes shared PHP functions
  (calculate_price and the stock helpers).
