# Deploying

> The three FTP secrets below are not set yet, so pushes do not reach the server.
> Until they are, upload changed files through cPanel.

Every push to `main` deploys automatically through GitHub Actions
(`.github/workflows/deploy.yml`). It uploads only the files that changed to
`public_html` on the cPanel host over FTPS. You can also run it by hand from
GitHub → Actions → "Deploy to cPanel" → Run workflow.

## One-time setup

1. **cPanel → FTP Accounts → Add FTP Account**
   - Log in: e.g. `deploy`
   - Password: generate a strong one
   - Directory: `public_html` (exactly this, so the account can't reach anything outside the site)
   - Create. The full username will look like `deploy@logitechelevators.com`.

2. **GitHub → repo Settings → Secrets and variables → Actions → New repository secret**, add three:

   | Name | Value |
   |---|---|
   | `FTP_SERVER` | `logitechelevators.com` (or the "FTP Server" shown under cPanel → FTP Accounts → Configure FTP Client) |
   | `FTP_USERNAME` | `deploy@logitechelevators.com` |
   | `FTP_PASSWORD` | the password from step 1 |

3. Push to `main` (or Run workflow). The first run uploads every file in the repo
   once (~90 MB, includes `content/` and `media/` videos); later runs upload only changes.

## Notes

- Files on the server that are not in this repo (`logitech_crm`, `application`,
  `system`, `cgi-bin`, `index.php`, etc.) are never modified or deleted.
- Deleting a file from the repo deletes it from the server on the next deploy
  (only if it was uploaded by this workflow).
- If FTPS fails with a TLS/certificate error, change `protocol: ftps` to `ftp`
  in the workflow (less secure; the password is then sent unencrypted).

## Local preview

Links use clean URLs (`/about`), which the server's `.htaccess` maps to
`about.html`. Opening the files directly will not follow those links.

## Enquiry form

`enquiry.php` emails the popup and contact form to `sales@logitechelevators.com`,
sent from `info@logitechelevators.com`. Both addresses are set at the top of the file.

## Server rules in public_html/.htaccess (already applied)

`.htaccess` is not in this repo because cPanel also writes to it. This block sits
directly under the first `RewriteEngine On`. The previous version is saved in the
account's home folder as `htaccess-backup-before-seo.txt`.

```apache
# One address for the site: https, no www, no /index (CRM left as it is)
RewriteCond %{HTTP_HOST} ^www\.logitechelevators\.com$ [NC]
RewriteCond %{REQUEST_URI} !^/(logitech_crm|\.well-known)(/|$)
RewriteRule ^(.*)$ https://logitechelevators.com/$1 [R=301,L,NE]
RewriteCond %{HTTP_HOST} ^logitechelevators\.com$ [NC]
RewriteCond %{HTTPS} off
RewriteCond %{HTTP:X-Forwarded-Proto} !https
RewriteCond %{REQUEST_URI} !^/(logitech_crm|\.well-known)(/|$)
RewriteRule ^(.*)$ https://logitechelevators.com/$1 [R=301,L,NE]
RewriteCond %{THE_REQUEST} \s/index(\.html)?[\s?] [NC]
RewriteRule ^index(\.html)?$ https://logitechelevators.com/ [R=301,L]

<IfModule mod_expires.c>
  ExpiresActive On
  ExpiresByType image/webp "access plus 1 month"
  ExpiresByType image/jpeg "access plus 1 month"
  ExpiresByType image/png "access plus 1 month"
  ExpiresByType image/svg+xml "access plus 1 month"
  ExpiresByType video/mp4 "access plus 1 month"
</IfModule>
```
