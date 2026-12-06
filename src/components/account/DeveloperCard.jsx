const DEVELOPER = {
  name: "Kuldeep Kumar",
  location: "Rohtak, Haryana, India",
  links: [
    { label: "GitHub", href: "https://github.com/MrKuldeep01/megaBlog_React", icon: "ri-github-fill" },
    { label: "LinkedIn", href: "https://www.linkedin.com/in/kuldeep-kumar-a4b71a258/", icon: "ri-linkedin-box-fill" },
    { label: "Email", href: "mailto:kkharoliya20@gmail.com", icon: "ri-mail-send-line" },
  ],
};

// Small "About the developer" note at the bottom of the account page.
const DeveloperCard = () => (
  <aside className="rounded-xl border border-slate-200 bg-slate-50 px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-sm text-slate-500">
    <div>
      <p className="text-xs font-medium uppercase tracking-wide text-slate-400">About the developer</p>
      <p className="mt-0.5 font-medium text-slate-700">{DEVELOPER.name}</p>
      <p className="text-xs">
        <i className="ri-map-pin-line"></i> {DEVELOPER.location}
      </p>
    </div>
    <div className="flex items-center gap-3">
      {DEVELOPER.links.map((link) => (
        <a
          key={link.label}
          href={link.href}
          title={link.label}
          aria-label={link.label}
          target={link.href.startsWith("http") ? "_blank" : undefined}
          rel="noreferrer"
          className="text-slate-400 hover:text-indigo-600 transition-colors"
        >
          <i className={`${link.icon} text-lg`}></i>
        </a>
      ))}
    </div>
  </aside>
);

export default DeveloperCard;
