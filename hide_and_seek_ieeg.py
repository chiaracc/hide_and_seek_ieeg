"""
hide_and_seek.py

No-pumpkin version of the hide-and-seek task.
Participants press 1-4 to indicate which box (left to right) the target animal is in.
No pumpkins are shown. Stimulus stays on screen until participant responds.

Requires:
    - PsychoPy >= 2023.1
    - trial sequence JSON/JS files in ./trial_seqs/
    - image assets in ./static/img/ (1.png-6.png, bee.png, no_bee.png)

Usage:
    python hide_and_seek.py

Trial sequence JSON format:
    {
        "freq_animals": [a, b],     # the 2 original animal indices that are frequent
        "rare_animals": [c, d, e, f],
        "trials": [[...16 values...], ...]
    }

Each trial row (16 values, all in original animal-index space):
    row[0]    ep_idx        global episode index
    row[1]    ep            correct animal index (0-5, original space)
    row[2]    t             trial index within episode (0-based)
    row[3]    this_type     0=first-trial, 1=FF-type1, 2=FF-type2, 3=random-ep
    row[4:10] Cs_list       C0..C5 role assignments (original animal indices)
    row[10:16] stim         stim[animal_idx] = box (0-3) for each animal

Switch categories (from C0=prev target, C1=new target):
    FF  both frequent
    FR  freq -> rare
    RF  rare -> freq
    RR  both rare
    random  random-trial episode
    first   ep_idx == 0
"""

from psychopy import visual, core, event, logging

import json
import random
import csv
import re
import time
import glob
import faulthandler
from datetime import datetime
from pathlib import Path
import numpy as np

faulthandler.enable()

# ─────────────────────────────────────────────
# TIMING CONSTANTS
# ─────────────────────────────────────────────
S_ITI                 = 0.700
MAX_RT                = 60.000
WRONGKEY_MSG_DURATION = 1.000
TIMEOUT_MSG_DURATION  = 1.000
REWARD_PROB           = 1.0

def _make_iti_distribution(lo=0.8, hi=1.2, n_bins=20):
    bins = np.linspace(lo, hi, n_bins)
    probs = np.ones(n_bins) / n_bins
    return bins.tolist(), probs.tolist()

ALL_TIMINGS, SAMPLING_PS = _make_iti_distribution()

# Experiment structure
TOTAL_N_RUNS = 6
BREAK_EPS    = {11, 24, 36}   # episode positions within 48-block that trigger run breaks
MIN_NTRIALS  = 5
MIN_CORRECT  = 3
MAX_NTRIALS  = 16
SWITCH_PROB  = 0.25

# Trial sequence structure
NFREQS               = 2      # animals 0,1 are frequent; 2-5 are rare
RANDOM_TR_POSITIONS  = {3, 6, 11, 16, 24, 26, 30, 36, 40}  # within 48-ep block

# Switch type labels
TYPE_LABELS = {0: 'first', 1: 'FF_type1', 2: 'FF_type2', 3: 'random'}

# Practice counts
NUM_PRE_PRE_PRACTICE = 8
NUM_PRE_PRACTICE     = 8
NUM_PRACTICE         = 12

# Keys
ACTION_KEYS          = ['1', '2', '3', '4']
ACTION_KEYS_PRACTICE = ['1', '2', '3', '4']
EXPERIMENTER_TRIGGER = '0'

# Paths
IMG_DIR       = Path('static/img')
TRIAL_SEQ_DIR = Path('trial_seqs')
DATA_DIR      = Path('data')
DATA_DIR.mkdir(exist_ok=True)

# Layout
AR = 982 / 1512

RECT_POSITIONS = [(-0.55, 0.0), (-0.18, 0.0), (0.18, 0.0), (0.55, 0.0)]
RECT_WIDTH     = 0.32
RECT_HEIGHT    = 0.85
IMG_W          = 0.30 * AR
IMG_H          = 0.30
BEE_W          = 0.22 * AR
BEE_H          = 0.22
IMG_Y_SINGLE   = 0.00
IMG_Y_TOP      = 0.18
IMG_Y_BOT      = -0.18

# Photodiode sync square (for iEEG timing alignment)
# Toggles black/white in sync with stimulus onset/offset.
# Resize/reposition PHOTODIODE_SIZE / PHOTODIODE_MARGIN to match your physical sensor.
PHOTODIODE_ENABLED = True
PHOTODIODE_CORNER  = 'bottom_left'   # 'bottom_left' or 'bottom_right'
PHOTODIODE_SIZE    = 0.15            # width/height of the square, in norm units
PHOTODIODE_MARGIN  = 0.02            # gap from the screen edge, in norm units


# ─────────────────────────────────────────────
# TRIAL SEQUENCE PARSING
# ─────────────────────────────────────────────

def _parse_switch_cat(ep_idx, C0, C1, is_random_ep, freq_set):
    """Derive human-readable switch category from C-roles."""
    if ep_idx == 0:
        return 'first'
    if is_random_ep:
        return 'random'
    c0f = C0 in freq_set
    c1f = C1 in freq_set
    if c0f and c1f:   return 'FF'
    if c0f:           return 'FR'
    if c1f:           return 'RF'
    return 'RR'


def parse_trial_row(row, freq_set):
    """
    Parse one row of the trial sequence into a structured dict.

    Parameters
    ----------
    row : list of numbers (length 16)
    freq_set : set of 2 ints
        The original animal indices that are frequent (from file metadata).
    """
    ep_idx    = int(row[0])
    ep        = int(row[1])   # correct animal index
    t         = int(row[2])   # trial within episode
    this_type = int(row[3])

    C0, C1, C2, C3, C4, C5 = [int(row[4 + i]) for i in range(6)]

    # stim[animal_idx] = box (0-3)
    # This is what draw_stimulus needs as action_seq
    box_per_animal = [int(row[10 + i]) for i in range(6)]

    target_box  = box_per_animal[ep]
    block       = ep_idx // 48
    ep_idx_mod  = ep_idx % 48

    is_random_ep   = (ep_idx > 0) and (ep_idx_mod in RANDOM_TR_POSITIONS)
    is_post_switch = (ep_idx > 0) and (not is_random_ep) and (t in {0, 1, 2})
    switch_cat     = _parse_switch_cat(ep_idx, C0, C1, is_random_ep, freq_set)

    return {
        'ep_idx':          ep_idx,
        'ep':              ep,
        't':               t,
        'this_type':       this_type,
        'type_label':      TYPE_LABELS.get(this_type, str(this_type)),
        'C0': C0, 'C1': C1, 'C2': C2, 'C3': C3, 'C4': C4, 'C5': C5,
        'Cs_list':         [C0, C1, C2, C3, C4, C5],  # stim_seq in original naming
        'box_per_animal':  box_per_animal,   # action_seq in original naming
        'target_box':      target_box,
        'is_random_ep':    is_random_ep,
        'is_post_switch':  is_post_switch,
        'switch_cat':      switch_cat,
        'block':           block,
    }


def load_trial_sequence(forced_file=None):
    """
    Load and parse a trial sequence file.

    Supports two formats:
      - New format (dict):  {"freq_animals": [...], "rare_animals": [...], "trials": [[...],...]}
      - Legacy format:      bare list of rows (assumes freq_animals = [0, 1])

    Parameters
    ----------
    forced_file : str or None
        If given, load exactly this file instead of randomly choosing one.
        Used when resuming a session, so the participant gets the identical
        trial sequence as their interrupted session.

    Returns
    -------
    trials : list of dicts (one per trial row, from parse_trial_row)
    chosen : str, the path of the file that was loaded
    """
    if forced_file is not None:
        if not Path(forced_file).exists():
            raise FileNotFoundError(f"Trial sequence file not found: {forced_file}")
        chosen = forced_file
    else:
        files = sorted(glob.glob(str(TRIAL_SEQ_DIR / '*.json')))
        if not files:
            files = sorted(glob.glob(str(TRIAL_SEQ_DIR / '*.js')))
        if not files:
            raise FileNotFoundError(f"No trial sequence files found in {TRIAL_SEQ_DIR}")
        chosen = random.choice(files)

    logging.info(f"Loading trial sequence: {chosen}")

    text = Path(chosen).read_text().strip()
    if text.startswith(('var ', 'let ', 'const ')):
        text = re.split(r'=', text, maxsplit=1)[1].strip().rstrip(';')

    data = json.loads(text)

    if isinstance(data, dict):
        raw_rows = data['trials']
    else:
        raw_rows = data

    # Frequent animals are always indices 0 and 1 in the trial sequence;
    # which images appear for those indices is handled by the img_order shuffle.
    freq_set = {0, 1}
    trials   = [parse_trial_row(row, freq_set) for row in raw_rows]

    logging.info(
        f"Loaded {len(trials)} trial rows | "
        f"{trials[-1]['ep_idx']+1} episodes | "
        f"{trials[-1]['block']+1} block(s)"
    )
    return trials, chosen


# ─────────────────────────────────────────────
# HELPERS
# ─────────────────────────────────────────────

def sample_iti():
    r = random.random()
    cumulative = 0.0
    for t, p in zip(ALL_TIMINGS, SAMPLING_PS):
        cumulative += p
        if r <= cumulative:
            return t
    return ALL_TIMINGS[-1]


def get_two_random_ints(lo, hi):
    i1 = random.randint(lo, hi)
    i2 = i1
    while i2 == i1:
        i2 = random.randint(lo, hi)
    return [i1, i2]


def save_data(data_rows, file_name):
    if not data_rows:
        logging.warning(f"No data to save for {file_name}")
        return

    path_csv = DATA_DIR / f"{file_name}.csv"
    keys = data_rows[0].keys()
    with open(path_csv, 'w', newline='') as f:
        writer = csv.DictWriter(f, fieldnames=keys)
        writer.writeheader()
        writer.writerows(data_rows)

    path_json = DATA_DIR / f"{file_name}.json"
    with open(path_json, 'w') as f:
        json.dump(data_rows, f, indent=2)
    logging.info(f"Data saved: {file_name}")


def find_prior_session_params(subj_id):
    """
    Locate the most recent saved '_params.json' for this participant and
    return (img_order, trial_seq_file), so a resumed session can reuse the
    exact same image-to-animal mapping and trial sequence file as the
    interrupted session. Without this, a resumed session could reshuffle
    which image represents which animal, or draw a different random trial
    sequence file, silently breaking continuity with what the participant
    already learned.
    """
    pattern = str(DATA_DIR / f"hide_and_seek_subj{subj_id}_*_params.json")
    matches = sorted(glob.glob(pattern))
    if not matches:
        raise FileNotFoundError(
            f"Cannot resume: no prior session params found for participant "
            f"'{subj_id}' matching {pattern}"
        )
    latest = matches[-1]
    with open(latest) as f:
        data = json.load(f)

    img_order = data.get('img_order')
    if img_order is None:
        raise ValueError(
            f"Cannot resume: prior params file {latest} is missing 'img_order'."
        )

    trial_seq_file = data.get('trial_seq_file')
    if trial_seq_file is None:
        # Params file predates trial_seq_file tracking (older script
        # version). Recover it manually rather than silently guessing.
        print(
            f"\nWARNING: {latest} was saved before this script tracked which "
            "trial_seq file was used, so it can't be recovered automatically.\n"
            "Check that session's PsychoPy log (terminal output or .log file) "
            "for a line like:\n"
            "    INFO    Loading trial sequence: trial_seqs/91.json\n"
        )
        while True:
            raw = input(
                "Enter that trial_seq filename (e.g. 'trial_seqs/91.json'), "
                "or leave blank to abort: "
            ).strip()
            if raw == '':
                raise ValueError(
                    "Cannot resume without knowing the original trial_seq file."
                )
            if Path(raw).exists():
                trial_seq_file = raw
                break
            print(f"'{raw}' does not exist — check the path and try again.")

    logging.info(f"Resuming using prior session params: {latest}")
    return img_order, trial_seq_file


def get_participant_info():
    print('\n' + '='*40)
    print('HIDE AND SEEK EXPERIMENT')
    print('='*40)
    subj_id = input('Participant ID: ').strip()
    if not subj_id:
        raise ValueError('Participant ID cannot be empty.')
    practice = input('Run practice? (y/n): ').strip().lower()

    continuing_ans = input(
        'Is this a new experiment or are you continuing? (n/c): '
    ).strip().lower()
    resume = continuing_ans.startswith('c')

    start_run = 0
    if resume:
        while True:
            raw = input(
                f'How many runs did you complete already? (0-{TOTAL_N_RUNS - 1}): '
            ).strip()
            if raw.isdigit() and 0 <= int(raw) <= TOTAL_N_RUNS - 1:
                start_run = int(raw)
                break
            print(f'Please enter a whole number between 0 and {TOTAL_N_RUNS - 1}.')

    print('='*40 + '\n')
    return subj_id, practice == 'y', resume, start_run


# ─────────────────────────────────────────────
# EXPERIMENT CLASS
# ─────────────────────────────────────────────

class HideAndSeek:

    def __init__(self, subj_id, run_practice=True, resume=False, start_run=0):
        self.subj_id           = subj_id
        self.do_practice        = run_practice
        self.resume             = resume
        self.start_run          = start_run
        self.task_name         = 'hide_and_seek'
        d = datetime.now()
        self.file_name         = f"{self.task_name}_subj{subj_id}_{d.strftime('%Y-%m-%d_%H-%M')}"
        self.all_data          = []

        # If resuming, reuse the exact image-to-animal mapping and trial
        # sequence file from the interrupted session (see
        # find_prior_session_params for why this matters). Do this before
        # opening the fullscreen window, since it may prompt at the
        # terminal if the prior params file is missing trial_seq_file.
        prior_img_order      = None
        prior_trial_seq_file = None
        if self.resume:
            prior_img_order, prior_trial_seq_file = find_prior_session_params(subj_id)

        self.win = visual.Window(
            size=[1512, 982],
            fullscr=True,
            color='white', colorSpace='rgb255',
            units='norm', allowGUI=False,
            checkTiming=False,
            waitBlanking=False,
            useFBO=False,
        )
        self.win.mouseVisible = False
        self.clock = core.Clock()

        # Shuffle which image file maps to which animal index (0-5),
        # same logic as the JS version: images = shuffle(images).
        # img_order[i] = which image file (1-6) is shown for animal index i.
        if prior_img_order is not None:
            img_paths = [IMG_DIR / f'{i}.png' for i in prior_img_order]
        else:
            img_paths = [IMG_DIR / f'{i}.png' for i in [1, 2, 3, 4, 5, 6]]
            random.shuffle(img_paths)
        self.img_order = [int(p.stem) for p in img_paths]  # e.g. [3,1,5,2,6,4]
        logging.info(f"Image order (animal_idx -> image_file): {self.img_order}")

        for i, p in enumerate(img_paths):
            if not p.exists():
                print(f"WARNING: {p.name} not found (animal index {i})")

        def get_safe_path(stem):
            p_png = IMG_DIR / f"{stem}.png"
            p_svg = IMG_DIR / f"{stem}.svg"
            return str(p_png) if p_png.exists() else str(p_svg)

        # img_stims[i] is the visual stimulus for animal index i after shuffling
        self.img_stims = [
            visual.ImageStim(self.win, image=str(p),
                             size=(IMG_W, IMG_H), units='norm',
                             interpolate=False)
            for p in img_paths
        ]

        # pre-pre-practice always uses image 5.png; find its shuffled index
        self.image_idx_of_img5 = self.img_order.index(5)

        self.bee_stim = visual.ImageStim(
            self.win, image=get_safe_path('bee'),
            size=(BEE_W, BEE_H), units='norm', interpolate=False)

        self.no_bee_stim = visual.ImageStim(
            self.win, image=get_safe_path('no_bee'),
            size=(BEE_W, BEE_H), units='norm', interpolate=False)

        self.rect_borders = [
            visual.Rect(self.win, width=RECT_WIDTH, height=RECT_HEIGHT,
                        pos=pos, lineColor='black', fillColor='white',
                        lineWidth=3, units='norm')
            for pos in RECT_POSITIONS
        ]

        self.fixation = visual.TextStim(
            self.win, text='+', color='black', height=0.12, units='norm')
        self.msg_stim = visual.TextStim(
            self.win, text='', color='black', height=0.065,
            wrapWidth=1.6, units='norm')

        # Photodiode sync square: fixed corner, toggles black/white to mark
        # stimulus onset/offset for iEEG timing alignment.
        pd_half = PHOTODIODE_SIZE / 2
        pd_x = (1 - pd_half - PHOTODIODE_MARGIN)
        if PHOTODIODE_CORNER == 'bottom_left':
            pd_x = -pd_x
        pd_y = -(1 - pd_half - PHOTODIODE_MARGIN)
        self.photodiode = visual.Rect(
            self.win, width=PHOTODIODE_SIZE, height=PHOTODIODE_SIZE,
            pos=(pd_x, pd_y), fillColor='black', lineColor='black',
            units='norm', autoLog=False)

        self.trial_sequence, self.trial_seq_file = load_trial_sequence(
            forced_file=prior_trial_seq_file)

    # ── Drawing ──────────────────────────────────────────────────────────────

    def draw_photodiode(self, on):
        """Draw the photodiode sync square. Call right before every win.flip()
        that should carry a sync signal. `on=True` marks stimulus presence
        (white), `on=False` marks its absence (black)."""
        if not PHOTODIODE_ENABLED:
            return
        color = 'white' if on else 'black'
        self.photodiode.fillColor = color
        self.photodiode.lineColor = color
        self.photodiode.draw()

    def draw_rects(self):
        for r in self.rect_borders:
            r.draw()

    def draw_fixation(self):
        self.win.color = 'white'
        self.fixation.draw()
        self.draw_photodiode(False)
        self.win.flip()

    def draw_stimulus(self, box_per_animal):
        """
        Draw all 6 animals in their assigned boxes.

        Parameters
        ----------
        box_per_animal : list[6]
            box_per_animal[animal_idx] = box index (0-3, left to right).
            Directly from row['box_per_animal'].
        """
        self.draw_rects()

        # Group animals by box, preserving draw randomisation within boxes
        box_contents = {i: [] for i in range(4)}
        draw_order = list(range(6))
        random.shuffle(draw_order)
        for animal_idx in draw_order:
            box_contents[box_per_animal[animal_idx]].append(animal_idx)

        for box_idx, animals in box_contents.items():
            rx, ry = RECT_POSITIONS[box_idx]
            if len(animals) == 1:
                self.img_stims[animals[0]].pos = (rx, ry + IMG_Y_SINGLE)
                self.img_stims[animals[0]].draw()
            elif len(animals) == 2:
                self.img_stims[animals[0]].pos = (rx, ry + IMG_Y_TOP)
                self.img_stims[animals[0]].draw()
                self.img_stims[animals[1]].pos = (rx, ry + IMG_Y_BOT)
                self.img_stims[animals[1]].draw()

    def draw_stimulus_single(self, animal_idx, box_idx):
        """Draw a single animal in a single box (used in pre-pre-practice)."""
        self.draw_rects()
        rx, ry = RECT_POSITIONS[box_idx]
        self.img_stims[animal_idx].pos = (rx, ry + IMG_Y_SINGLE)
        self.img_stims[animal_idx].draw()

    def draw_correct_feedback(self, target_box):
        """Show bee in the correct box."""
        self.draw_rects()
        rx, ry = RECT_POSITIONS[target_box]
        self.bee_stim.pos = (rx, ry)
        self.bee_stim.draw()
        self.draw_photodiode(False)
        self.win.flip()

    def draw_incorrect_feedback(self, pressed_box):
        """Show no-bee in the box the participant pressed."""
        self.draw_rects()
        rx, ry = RECT_POSITIONS[pressed_box]
        self.no_bee_stim.pos = (rx, ry)
        self.no_bee_stim.draw()
        self.draw_photodiode(False)
        self.win.flip()

    # ── ITI ──────────────────────────────────────────────────────────────────

    def run_iti(self, duration=None):
        if duration is None:
            duration = sample_iti()
        event.clearEvents()
        self.win.color = 'white'
        self.fixation.draw()
        self.draw_photodiode(False)
        self.win.flip()
        core.wait(duration)
        return duration

    # ── Trial ─────────────────────────────────────────────────────────────────

    def run_trial(self, trial_params):
        """
        Run one trial.

        trial_params keys (experiment trials):
            box_per_animal  list[6] from parse_trial_row
            correct_dim     int, correct animal index
            episode         int
            run             int
            t               int, trial within episode
            type_label      str
            switch_cat      str
            is_random_ep    bool
            is_post_switch  bool
            ep_idx          int

        trial_params keys (practice trials):
            box_per_animal  list[6]
            correct_dim     int
            show_single     bool  (pre-pre-practice only)
            single_box      int   (box for single-animal display)
            condition       str
        """
        event.clearEvents()

        box_per_animal = trial_params['box_per_animal']
        correct_dim    = trial_params['correct_dim']
        target_box     = box_per_animal[correct_dim]
        possible_keys  = trial_params.get('possible_keys', ACTION_KEYS)
        # key '1' -> box 0, '2' -> box 1, etc.
        correct_key    = possible_keys[target_box]

        self.win.color = 'white'
        if trial_params.get('show_single', False):
            self.draw_stimulus_single(correct_dim, trial_params['single_box'])
        else:
            self.draw_stimulus(box_per_animal)
        self.draw_photodiode(True)
        self.win.flip()

        trial_start = time.time()
        t0          = core.getTime()
        event.clearEvents()

        response_key = None
        rt           = None
        timer        = core.CountdownTimer(MAX_RT)

        while timer.getTime() > 0:
            pressed = event.getKeys(
                keyList=possible_keys + ['escape'],
                timeStamped=True
            )
            if pressed:
                key, ts = pressed[0]
                if key == 'escape':
                    save_data(self.all_data, self.file_name + '_AllRuns')
                    self.win.close()
                    core.quit()
                response_key = key
                rt = ts - t0
                break

        timeout   = response_key is None
        wrong_key = (not timeout) and (response_key not in possible_keys)
        correct   = (not timeout) and (not wrong_key) and (response_key == correct_key)
        reward    = (random.random() < REWARD_PROB) and correct

        # Box the participant pressed (None if timeout/wrong key)
        pressed_box = (possible_keys.index(response_key)
                       if (response_key in possible_keys) else None)

        feedback_time = time.time()

        if timeout:
            self.msg_stim.text = 'Please respond faster.\n\nTry again!'
            self.msg_stim.draw()
            self.draw_photodiode(False)
            self.win.flip()
            core.wait(TIMEOUT_MSG_DURATION)
        elif wrong_key:
            self.msg_stim.text = f'Use keys {possible_keys} to choose.\n\nTry again!'
            self.msg_stim.draw()
            self.draw_photodiode(False)
            self.win.flip()
            core.wait(WRONGKEY_MSG_DURATION)
        elif correct:
            self.draw_correct_feedback(target_box)
            core.wait(S_ITI)
        else:
            self.draw_incorrect_feedback(pressed_box)
            core.wait(S_ITI)

        self.win.color = 'white'
        self.draw_photodiode(False)
        self.win.flip()

        return {
            'subj_id':            self.subj_id,
            'condition':          trial_params.get('condition', 'experiment'),
            'episode':            trial_params.get('episode', None),
            'run':                trial_params.get('run', None),
            'trial':              trial_params.get('t', None),
            'trial_seq_type':     trial_params.get('this_type', None),
            'correct_dim':        correct_dim,
            'stim_seq':           trial_params.get('Cs_list', None),
            'action_seq':         box_per_animal,
            'key_answer':         correct_key,
            'key_press':          response_key,
            'rt':                 rt,
            'correct':            correct,
            'reward':             reward,
            'timeout':            timeout,
            'wrong_key':          wrong_key,
            'trial_start':        trial_start,
            'trial_end':          time.time(),
            'feedback_time':      feedback_time,
            'ITI_start_time':     None,
            'trial_ITI_duration': None,
        }

    # ── Practice ──────────────────────────────────────────────────────────────

    def _practice_box_per_animal(self, correct_dim):
        """Generate a random box assignment for practice trials."""
        boxes = list(range(4)) + get_two_random_ints(0, 3)
        random.shuffle(boxes)
        return boxes

    def run_pre_pre_practice(self):
        """Show target animal alone in one box; participant finds it."""
        correct_dim = self.image_idx_of_img5

        for t in range(NUM_PRE_PRE_PRACTICE):
            box_per_animal = self._practice_box_per_animal(correct_dim)
            single_box     = box_per_animal[correct_dim]
            iti_start      = time.time()
            iti            = self.run_iti(sample_iti())
            td             = self.run_trial({
                'box_per_animal': box_per_animal,
                'correct_dim':    correct_dim,
                'possible_keys':  ACTION_KEYS_PRACTICE,
                'show_single':    True,
                'single_box':     single_box,
                'condition':      'pre_pre_practice',
                'episode':        'practice',
                't':              t,
            })
            td['ITI_start_time']     = iti_start
            td['trial_ITI_duration'] = iti
            self.all_data.append(td)

        return correct_dim

    def run_pre_practice(self, correct_dim):
        """All animals visible; target is fixed."""
        for t in range(NUM_PRE_PRACTICE):
            box_per_animal = self._practice_box_per_animal(correct_dim)
            iti_start      = time.time()
            iti            = self.run_iti(sample_iti())
            td             = self.run_trial({
                'box_per_animal': box_per_animal,
                'correct_dim':    correct_dim,
                'possible_keys':  ACTION_KEYS_PRACTICE,
                'condition':      'pre_practice',
                'episode':        'practice',
                't':              t,
            })
            td['ITI_start_time']     = iti_start
            td['trial_ITI_duration'] = iti
            self.all_data.append(td)

    def run_practice(self, prev_correct_dim):
        """All animals visible; target switches once (participant must discover)."""
        correct_dim = prev_correct_dim
        while correct_dim == prev_correct_dim:
            correct_dim = random.randint(0, 5)

        for t in range(NUM_PRACTICE):
            box_per_animal = self._practice_box_per_animal(correct_dim)
            iti_start      = time.time()
            iti            = self.run_iti(sample_iti())
            td             = self.run_trial({
                'box_per_animal': box_per_animal,
                'correct_dim':    correct_dim,
                'possible_keys':  ACTION_KEYS_PRACTICE,
                'condition':      'practice',
                'episode':        'practice',
                't':              t,
            })
            td['ITI_start_time']     = iti_start
            td['trial_ITI_duration'] = iti
            self.all_data.append(td)

    # ── Instructions ─────────────────────────────────────────────────────────

    def show_instruction(self, text, keys=['space']):
        event.clearEvents()
        self.msg_stim.text   = text
        self.msg_stim.height = 0.065
        self.msg_stim.draw()
        self.draw_photodiode(False)
        self.win.flip()
        return event.waitKeys(keyList=keys)

    def instruction_1(self):
        self.show_instruction(
            "This is a practice round before the actual experiment.\n\n"
            "[Press SPACEBAR to continue]"
        )

    def instruction_2(self):
        event.clearEvents()
        self.win.color = 'white'
        visual.ImageStim(self.win, image=str(IMG_DIR / 'bee.png'),
                         size=(BEE_W, BEE_H), pos=(0, 0.72), units='norm').draw()
        visual.TextStim(
            self.win,
            text=("You are playing hide-and-seek with a bee!\n"
                  "The bee hides behind one of 6 bigger animals so you can't see it.\n"
                  "Your goal is to find the animal that the bee is hiding behind."),
            color='black', height=0.065, pos=(0, 0.42),
            wrapWidth=1.6, units='norm'
        ).draw()
        xs = [-0.75 + i * (1.5 / 5) for i in range(6)]
        for i, x in enumerate(xs):
            visual.ImageStim(self.win, image=str(IMG_DIR / f'{i+1}.png'),
                             size=(IMG_W, IMG_H), pos=(x, -0.02), units='norm').draw()
        visual.TextStim(self.win, text="[Press SPACEBAR to continue]",
                        color='black', height=0.065, pos=(0, -0.42),
                        units='norm').draw()
        self.draw_photodiode(False)
        self.win.flip()
        event.waitKeys(keyList=['space'])

    def instruction_3(self):
        event.clearEvents()
        self.win.color = 'white'
        visual.TextStim(
            self.win,
            text=("You will see a row of 4 boxes, in which the big animals move randomly.\n"
                  "Your goal is to find the animal that the bee is hiding behind.\n"
                  "Press [1, 2, 3, 4] for the box position left to right\n"
                  "where you think the target animal is (1=leftmost, 4=rightmost)."),
            color='black', height=0.065, pos=(0, 0.75), wrapWidth=1.6, units='norm'
        ).draw()

        # Reuse the real trial rendering (same rects, same image stims/sizes
        # as the actual game) so the demo matches what participants will see.
        demo_action_seq = [0, 0, 1, 2, 2, 3]
        self.draw_stimulus(demo_action_seq)

        visual.TextStim(self.win, text="[Press SPACEBAR to continue]",
                        color='black', height=0.065, pos=(0, -0.75),
                        units='norm').draw()
        self.draw_photodiode(False)
        self.win.flip()
        event.waitKeys(keyList=['space'])

    def instruction_5(self):
        self.show_instruction(
            "Now let's practice.\n"
            "You will see one animal in one box.\n"
            "Press [1, 2, 3, 4] for the box it is in (left to right).\n\n"
            "[Press SPACEBAR to continue]"
        )

    def instruction_6(self):
        self.show_instruction(
            "Good job! Now let's practice with all animals visible.\n"
            "Find the target animal and press the key for its box position.\n\n"
            "[Press SPACEBAR to continue]"
        )

    def instruction_7(self):
        self.show_instruction(
            "Press [1, 2, 3, 4] to choose the box (left to right)\n"
            "where the target animal is.\n\n"
            "[Press SPACEBAR to continue]"
        )

    def instruction_8(self):
        self.show_instruction(
            "Well done! In the real game, you'll need to figure out\n"
            "by yourself which animal the bee is hiding behind.\n"
            "In the next practice trials, try finding that animal.\n\n"
            "[Press SPACEBAR to continue]"
        )

    def instruction_9(self):
        self.show_instruction(
            "Don't worry if you are confused in the beginning,\n"
            "simply try following different animals,\n"
            "and you will quickly learn how to find the bee!\n\n"
            "[Press SPACEBAR to continue]"
        )

    def experiment_instruction_1(self):
        self.show_instruction(
            "Let's move on to the actual experiment!\n\n"
            "[Press SPACEBAR to continue]"
        )

    def experiment_instruction_2(self):
        self.show_instruction(
            "From now on, the bee might secretly move behind a different animal\n"
            "from time to time.\n"
            "If you stop finding the bee, try different animals to find it again.\n\n"
            "[Press SPACEBAR to continue]"
        )

    def experiment_instruction_3(self):
        self.show_instruction(
            "Your goal is to find the animal the bee is hiding behind\n"
            "and press the key for its box position.\n\n"
            "[Press SPACEBAR to continue]"
        )

    def experiment_instruction_4(self):
        self.show_instruction(
            "Press [1, 2, 3, 4] to choose the box (left to right)\n"
            "where the target animal is.\n\n"
            "[Press SPACEBAR to continue]"
        )

    def experiment_instruction_5(self):
        self.show_instruction(
            "Don't worry if you are confused in the beginning,\n"
            "simply try following different animals,\n"
            "and you will quickly learn how to find the bee!\n"
            "One important tip: the bee will hide more often behind 2 animals - try to learn which ones!\n"
            "When you are ready, you can start the experiment! \n\n"
            "[Press SPACEBAR to continue]"
        )

    # ── Experimenter trigger ──────────────────────────────────────────────────

    def wait_for_experimenter(self):
        event.clearEvents()
        self.msg_stim.text = 'Experimenter: press 0 when ready.'
        self.msg_stim.draw()
        self.draw_photodiode(False)
        self.win.flip()
        event.waitKeys(keyList=[EXPERIMENTER_TRIGGER])
        t = time.time()
        logging.info(f"Experiment started at {t}")
        return t

    # ── Main experiment loop ──────────────────────────────────────────────────

    def run_experiment(self, start_run=0):
        logging.info(f"run_experiment started (start_run={start_run})")

        prev_ep_idx  = -1
        ep_count     = -1   # local episode counter (resets logic per run)
        run_num      = 0
        skipping_ep  = False   # True = skip rest of current episode

        for tr in self.trial_sequence:
            ep_idx = tr['ep_idx']
            t      = tr['t']
            ep     = tr['ep']

            # ── Episode transition ────────────────────────────────────────
            if ep_idx != prev_ep_idx:
                ep_count    += 1
                prev_ep_idx  = ep_idx
                skipping_ep  = False

                # Run breaks are keyed to position within 48-block
                if ep_count > 0 and (ep_idx % 48) in BREAK_EPS:
                    run_num += 1
                    if run_num >= TOTAL_N_RUNS:
                        break
                    # Runs at or before the resume point were already
                    # completed in a previous session: fast-forward through
                    # their episodes silently (no break screen, no save,
                    # no experimenter wait — that already happened before).
                    if run_num > start_run:
                        save_data(self.all_data, f"{self.file_name}_run{run_num-1}")
                        self.show_instruction(
                            f"End of Run {run_num}. Press 6 to continue.", keys=['6'])
                        self.wait_for_experimenter()

            # ── Fast-forward past already-completed runs on resume ─────────
            if run_num < start_run:
                continue

            # ── Skip rest of completed episode ────────────────────────────
            if skipping_ep:
                continue

            # ── ITI ───────────────────────────────────────────────────────
            iti_dur   = sample_iti()
            iti_start = time.time()
            self.run_iti(iti_dur)

            # ── Trial ─────────────────────────────────────────────────────
            td = self.run_trial({
                **tr,                          # ep_idx, ep, t, type_label,
                                               # switch_cat, is_random_ep,
                                               # is_post_switch, block,
                                               # C0-C5, box_per_animal, target_box
                'correct_dim':   ep,
                'possible_keys': ACTION_KEYS,
                'condition':     'experiment',
                'episode':       ep_count,
                'run':           run_num,
            })
            td['ITI_start_time']     = iti_start
            td['trial_ITI_duration'] = iti_dur
            self.all_data.append(td)

            # ── Early-switch criterion ────────────────────────────────────
            ep_trials = [d for d in self.all_data if d['episode'] == ep_count]
            if len(ep_trials) >= MIN_CORRECT:
                last_n      = ep_trials[-MIN_CORRECT:]
                all_correct = all(d['correct'] for d in last_n)
                if all_correct and t >= (MIN_NTRIALS - 1):
                    if random.random() < SWITCH_PROB:
                        skipping_ep = True
                        logging.info(
                            f"Early switch: ep_count={ep_count} ep_idx={ep_idx} "
                            f"after {len(ep_trials)} trials"
                        )

            if event.getKeys(['escape']):
                break

    # ── Top-level ─────────────────────────────────────────────────────────────

    def run(self):
        try:
            if self.resume:
                logging.info(f"Resuming experiment at run {self.start_run}")
                self.show_instruction(
                    f"Resuming experiment.\n"
                    f"You will continue starting from Run {self.start_run + 1}.\n\n"
                    "[Press SPACEBAR to continue]"
                )
            elif self.do_practice:
                self.show_instruction(
                    "Welcome to the experiment.\n"
                    "This experiment requires your full attention.\n\n"
                    "[Press SPACEBAR to begin]"
                )
                self.instruction_1()
                self.instruction_2()
                self.instruction_3()
                self.instruction_5()
                correct_dim = self.run_pre_pre_practice()

                self.instruction_6()
                self.instruction_7()
                self.run_pre_practice(correct_dim)

                self.instruction_8()
                self.instruction_9()
                self.run_practice(correct_dim)

                while True:
                    keys = self.show_instruction(
                        "If you feel confident proceeding, press [Q].\n\n"
                        "To repeat the practice, press SPACEBAR.",
                        keys=['q', 'space']
                    )
                    if keys and keys[0].lower() == 'q':
                        break
                    self.instruction_1()
                    self.instruction_2()
                    self.instruction_3()
                    self.instruction_5()
                    correct_dim = self.run_pre_pre_practice()
                    self.instruction_6()
                    self.instruction_7()
                    self.run_pre_practice(correct_dim)
                    self.instruction_8()
                    self.instruction_9()
                    self.run_practice(correct_dim)

                self.experiment_instruction_1()
                self.experiment_instruction_2()
                self.experiment_instruction_3()
                self.experiment_instruction_4()
                self.experiment_instruction_5()

            self.wait_for_experimenter()
            event.clearEvents()
            core.wait(0.5)

            self.run_experiment(start_run=self.start_run)

            self.msg_stim.text = "The experiment has ended.\nThank you for your participation!"
            self.msg_stim.draw()
            self.draw_photodiode(False)
            self.win.flip()
            core.wait(5.0)

        except Exception:
            # core.quit() below raises SystemExit from inside `finally`,
            # which silently replaces/hides whatever exception got us here.
            # Print the real traceback now, before that happens.
            import traceback
            logging.flush()
            traceback.print_exc()
            raise

        finally:
            save_data(self.all_data, self.file_name + '_AllRuns')
            # Save image order and trial sequence file separately - one
            # record per session. On resume, these are read back so the
            # participant gets the identical image mapping and trial
            # sequence as their interrupted session.
            params_path = DATA_DIR / f"{self.file_name}_params.json"
            with open(params_path, 'w') as f:
                json.dump({
                    'subj_id':        self.subj_id,
                    'img_order':      self.img_order,
                    'trial_seq_file': self.trial_seq_file,
                }, f, indent=2)
            logging.info(f"Participant params saved: {params_path}")
            self.win.close()
            core.quit()


# ─────────────────────────────────────────────
# ENTRY POINT
# ─────────────────────────────────────────────

if __name__ == '__main__':
    logging.console.setLevel(logging.INFO)
    subj_id, run_practice, resume, start_run = get_participant_info()
    exp = HideAndSeek(subj_id=subj_id, run_practice=run_practice,
                       resume=resume, start_run=start_run)
    exp.run()