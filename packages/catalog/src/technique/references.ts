export const TECHNIQUE_REFERENCE_SOURCES = {
  nsca: {
    name: "NSCA · Exercise Technique Manual for Resistance Training, 4th ed.",
    author: "National Strength and Conditioning Association",
    url: "https://www.human-kinetics.co.uk/9781492596998/exercise-technique-manual-for-resistance-training/"
  },
  exrx: {
    name: "ExRx.net · Exercise Directory",
    author: "ExRx.net",
    url: "https://exrx.net/Lists/Directory"
  },
  ace: {
    name: "ACE · Exercise Library",
    author: "American Council on Exercise",
    url: "https://www.acefitness.org/resources/everyone/exercise-library/"
  },
  mayo: {
    name: "Mayo Clinic",
    author: "Mayo Clinic Staff",
    url: "https://www.mayoclinic.org/healthy-lifestyle/fitness/in-depth/weight-training/art-20045842"
  }
} as const;

export type TechniqueReference = {
  source: keyof typeof TECHNIQUE_REFERENCE_SOURCES;
  section: string;
  url: string;
};

export const nsca = (section: string): TechniqueReference => ({ source: "nsca", section, url: TECHNIQUE_REFERENCE_SOURCES.nsca.url });
export const exrx = (section: string, path: string): TechniqueReference => ({ source: "exrx", section, url: `https://exrx.net/WeightExercises/${path}` });
export const ace = (section: string, path: string): TechniqueReference => ({ source: "ace", section, url: `${TECHNIQUE_REFERENCE_SOURCES.ace.url}${path}/` });
export const breathingReference: TechniqueReference = {
  source: "mayo",
  section: "Weight training: Do’s and don’ts of proper technique · Do breathe",
  url: TECHNIQUE_REFERENCE_SOURCES.mayo.url
};
