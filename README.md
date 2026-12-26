# nextVerse

**One ayah leads to the next.**

A Quran memorization app. Recall the next ayah from memory, work on the ones you struggle with, and keep what you have memorized.

## ✨ Features

- **Home** - A dashboard with your progress and everything the app offers
- **One Surah at a Time** - The next surah stays locked until every passage of the current one is Clean
- **Three Clear Places** - Memorize what is new, Revise what you know, Understand what you read
- **Record Yourself** - Record each ayah as you recite, then play it next to the Qari to compare. Recordings stay on your device
- **Two Methods** - Recite and reveal, or Masked words
- **Masked Words** - Go ayah by ayah with some words hidden; each word you tap costs a point, and the points set the grade (90% Clean, 60% Shaky)
- **Active Recall** - See one ayah, recite the next 1-10 from memory, then reveal
- **Spaced Repetition** - Start from a random memorized ayah and recall the next ones until the surah ends. Each ayah is a point: Failed loses it, Clean wins it back
- **Grading** - Clean / Shaky / Failed; 3 passages of the current surah are due each day
- **Understand** - Read 1-5 connected ayahs together
- **Tafsir Under Every Ayah** - Collapsible, from a named Bangla tafsir
- **Word by Word** - Bangla or English meaning under each Arabic word
- **12 Qaris** - Choose who recites
- **Free Practice** - The second way to revise: ungraded, in random order or one after another, from your surahs, a range, or the whole Quran. Flag the ayahs you struggle with and practice only those
- **Fonts and Text Size** - 4 Arabic fonts, adjustable size, and pinch zoom
- **Progressive Web App** - Install as a native app on mobile devices with offline support
- **Responsive Design** - Optimized for desktop, tablet, and mobile screens
- **Islamic Aesthetic** - Elegant emerald-gold color scheme with geometric Islamic design elements

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ and npm/yarn
- Modern browser with JavaScript enabled

### Installation

```bash
# Clone the repository
git clone https://github.com/yourusername/nextVerse.git
cd next-verse

# Install dependencies
npm install

# Run development server
npm run dev
```

Visit `http://localhost:3000` to see the application.

### Build for Production

```bash
npm run build
npm run start
```

## 📱 PWA Installation

The application is a Progressive Web App and can be installed on any device:

1. **Desktop (Chrome/Edge)**: Click the **Install** icon in the address bar
2. **iOS**: Tap **Share** > **Add to Home Screen**
3. **Android**: Tap menu (⋮) > **Install app**

Once installed, the app works offline with cached Quranic data.

## ⚙️ Configuration

### Settings

- **Method** - Recite and reveal, or Masked words, and how many words to hide
- **Ayahs in each passage** - 1 to 10
- **Qari** - Whose recitation plays
- **Word by word meaning** - Bangla, English or off
- **Bangla translation and tafsir** - Show or hide the translation, choose the tafsir
- **Show surah name during recall** - Off by default for a harder test
- **Play audio automatically** - Recite the shown ayah when it opens
- **Arabic font and text size**

Surahs, grades and settings are stored in the browser's `localStorage` only.

### Fonts

The app includes professional Arabic fonts optimized for Quranic readability:

- **Amiri Quran** (default) - Made for fully vowelled Quran text
- **Amiri** - The same design for general text
- **Al Mushaf Quran** - Traditional Quran manuscript style
- **Muhammadi Quranic** - Modern calligraphic elegance  
- **Nabi** - Refined contemporary rendering

## 🛠️ Tech Stack

- **Framework**: [Next.js 16](https://nextjs.org/) (React 19 + Webpack)
- **Styling**: [Tailwind CSS 4](https://tailwindcss.com/)
- **PWA**: [next-pwa](https://github.com/shadowwalker/next-pwa)
- **Data**: [Al-Quran API](https://alquran.cloud/) + [Quran.com API](https://quran.com/developers)
- **Language**: TypeScript
- **Deployment**: Vercel-ready

## 📚 Data Sources

- **Arabic Text & Translations**: Al-Quran Cloud API
- **Bengali Translation**: Quran.com API (Resource ID: 161)
- **Surah Metadata**: Integrated from public Quran databases

## 🚢 Deployment

### Deploy to Vercel (Recommended)

```bash
# Push to GitHub
git push origin main

# Import to Vercel
# 1. Go to vercel.com/new
# 2. Connect your GitHub repository
# 3. Vercel auto-detects Next.js configuration
# 4. Click Deploy
```

**Important**: Vercel automatically handles the `--webpack` flag configured in `package.json`, ensuring PWA compatibility.

### Environment Variables

No environment variables required for basic functionality. Future API integrations can be added in `next.config.ts`.

## 📖 Usage Examples

### Memorizing
1. Open **Memorize** and choose a surah. After the first grade, the others lock
2. Recite the next ayahs from memory, then tap **Reveal and check**
3. Grade yourself. Every passage must be Clean to finish the surah and open the next
4. Completed surahs move to **Revise** for spaced repetition: Clean lengthens the interval (3, 7, 14, 30, 60, 90 days), Shaky shortens it, Failed brings it back tomorrow

### Tests

```bash
npm test
```

## 🎨 Customization

### Colors & Theme

Edit the `--color-*` and `--font-*` variables in `src/app/globals.css`.

### Add New Fonts

Add `.ttf` files to `public/font/` and update `src/app/globals.css`:

```css
@font-face {
  font-family: 'YourFont';
  src: url('/font/YourFont.ttf') format('truetype');
}
```

Then add to the Settings dropdown in `src/app/page.tsx`.

## 🐛 Troubleshooting

### App Not Loading?
- Clear browser cache: `Ctrl+Shift+Delete`
- Hard refresh: `Ctrl+Shift+R` (Windows) or `Cmd+Shift+R` (Mac)
- Check console for errors: `F12` → Console tab

### PWA Not Installing?
- Ensure you're on **HTTPS** (required for PWA, automatic with Vercel)
- Check `public/manifest.json` exists
- Verify service worker in DevTools: `F12` → Application → Service Workers

### Fonts Not Displaying?
- Ensure `public/font/` directory contains all 3 font files
- Clear cache and restart dev server
- Check browser console for font loading errors

## 📄 License

This project is licensed under the **MIT License**

### Attribution

- **Quranic Data**: Al-Quran Cloud API (Open Source)
- **Bengali Translations**: Islamic Network (quran.com)
- **Arabic Fonts**: Various open-source foundries
- **Icons**: Material Symbols by Google (Apache 2.0)

## 🤝 Contributing

Contributions are welcome! Areas for improvement:

- [ ] Additional language translations
- [ ] More Arabic font options
- [ ] User account sync across devices
- [ ] Memorization progress tracking
- [ ] Community verse reflections

To contribute:
1. Fork the repository
2. Create a feature branch: `git checkout -b feature/amazing-feature`
3. Commit changes: `git commit -m 'Add amazing feature'`
4. Push to branch: `git push origin feature/amazing-feature`
5. Open a Pull Request

## 📞 Support

- **Issues**: GitHub Issues for bug reports and feature requests
- **Email**: Open GitHub discussions for questions

## 🙏 Acknowledgments

- Al-Quran Cloud for providing free Quranic data
- Islamic Network for Bengali translations
- Next.js team for the incredible framework
- Vercel for seamless deployment

---

**Made with ❤️ for Islamic learners worldwide**

*"Read in the name of your Lord" - Quran 96:1*

