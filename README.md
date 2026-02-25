# Silver Jubilee Terminal (Next.js)

One-page interactive terminal experience for a 25th anniversary surprise.

## Run

```bash
npm install
npm run dev
```

Then open `http://localhost:3000`.

## Customize

Edit these blocks in `/Users/kj16/Desktop/silver_jubilee/components/terminal/Terminal.js`:

- `DIRECTORY_TREE`: virtual folder structure for `ls`/`cd`.
- `FILE_PAYLOADS`: text shown by `cat`.
- `TICKET_INFO`: reveal card details for the `ticket` command.
  - Optional real image: place file in `/Users/kj16/Desktop/silver_jubilee/public/ticket.png` and set `imagePath: "/ticket.png"`.

## Implemented commands

- `help`
- `ls [path]`
- `cd [path]`
- `pwd`
- `cat [file]`
- `whoami`
- `date`
- `echo [text]`
- `ticket` (and `reveal` alias)
- `clear`
