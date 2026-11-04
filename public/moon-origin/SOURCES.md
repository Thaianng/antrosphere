# Moon origin simulation

`impact.bin` and `impact.json` are 15,000 of the 60,000 particles from `scripts/moon-impact-sim.py`, packed by `scripts/moon-impact-export.py --particles 15000 --end-h 24`.

`disk.bin` and `disk.json` are 1,500 of the 6,035 bodies from `scripts/moon-accretion-sim.py --split 5 --seed 2 --days 365`, started from the 24-hour disk of that impact run and packed by `scripts/moon-accretion-export.py --bodies 1500 --end-d 180 --fine-until-d 1.5 --coarse-min 120`, which keeps every body that grew 20 times over.

Collision rule after Ida et al. (1997) and Kokubo et al. (2000), as used in Canup (2004): a pair merges only if it fits inside its Hill sphere and stays bound after an inelastic bounce. Disk of 1.67 lunar masses; after 365 days this run has a largest body of 0.90 lunar masses at 4.3 Earth radii, 0.51 fell into Earth and 0.13 escaped. Two other seeds ended at 0.69 (0.71 fell into Earth), and at 0.68 beside a second body of 0.43. The Ida scaling in Canup (2004), eq. 1, gives about 1.5 for this disk, above all three runs. Left out: vapour and its slow radiative cooling, tides, and Earth's oblateness. An illustration, not research output.

Impact family: Canup (2004), Icarus 168, "Simulations of a late lunar-forming impact" (impactor 13% of the total mass, 30% iron, speed near mutual escape).
Own run at 60,000 particles over 24 simulated hours: angular momentum constant at 1.21 times today's Earth-Moon value, about 1.7 lunar masses in orbit, of which 72% came from the impactor. An illustration, not research output.
