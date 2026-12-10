import { Navigate, NavLink, useNavigate, useParams } from 'react-router-dom';

// Models
import { ConfigurationSection } from '../../../models/configurationSection.model';
// Components
import { Button } from '../../ui/Button/Button';
import { configurationSections as defaultSections } from './configurationSections';

type Props = {
  /** Sections to show (defaults to the sections of the application; overridden in tests and stories). */
  sections?: ConfigurationSection[];
};

/**
 * Configuration page: a menu of sections and the content of the selected one (route /configuration/:sectionId).
 * An unknown or missing section id opens the first section.
 */
export const Configuration = ({ sections = defaultSections }: Props) => {
  const navigate = useNavigate();
  const { sectionId } = useParams();
  const section = sections.find((s) => s.id === sectionId);

  if (!section) {
    return <Navigate to={`/configuration/${sections[0].id}`} replace />;
  }

  const SectionContent = section.component;

  return (
    // Bottom padding: room for the floating theme controls.
    <div className="min-h-screen w-full p-2 pb-24 md:p-4 md:pb-24 lg:p-8 lg:pb-28">
      <div className="mx-auto max-w-7xl rounded-3xl bg-[rgba(255,255,255,0.9)] p-4 lg:p-8">
        <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-3xl lg:text-5xl text-primary">⚙️ Configuration</h1>
          <Button onClick={() => navigate('/')} className="text-lg lg:text-2xl">⬅️ Back to home</Button>
        </header>

        <div className="flex flex-col gap-6 lg:flex-row">
          <nav aria-label="Configuration sections" className="shrink-0 lg:w-56">
            <ul className="flex gap-2 overflow-x-auto lg:flex-col">
              {sections.map((s) => (
                <li key={s.id} className="shrink-0">
                  <NavLink
                    to={`/configuration/${s.id}`}
                    className={({ isActive }) => 'flex items-center gap-2 rounded-xl border-2 px-4 py-2 text-lg transition-colors ' +
                      (isActive ? 'border-quaternary bg-quaternary text-white' : 'border-quaternary/40 text-quaternary hover:bg-quaternary/15')}
                  >
                    <span aria-hidden="true">{s.icon}</span>{s.title}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>

          <section aria-labelledby="configuration-section-title" className="min-w-0 flex-1">
            <h2 id="configuration-section-title" className="text-2xl lg:text-4xl text-primary">
              <span aria-hidden="true">{section.icon} </span>{section.title}
            </h2>
            <p className="mb-6 mt-1 text-gray-700">{section.description}</p>
            <SectionContent />
          </section>
        </div>
      </div>
    </div>
  );
};
