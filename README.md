# dentalimplantsdelhi.com

Static site for Dr Pushkar Sobti, hosted free on GitHub Pages. `.github/workflows/deploy.yml` publishes the repository root on every push to main and daily at 00:10 IST. Blog posts can be merged ahead of their date: `_tools/date_gate.py` hides any post whose `datePublished` is still in the future (India time), so each goes live on its own date.
`_redirects` is the old Netlify redirect file; on GitHub Pages the workflow turns `/home` and `/blog` into redirect pages instead.
