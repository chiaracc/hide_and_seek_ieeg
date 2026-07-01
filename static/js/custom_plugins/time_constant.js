F_ITI = 300; // If get F wrong, wait F_ITI and present F again (actually 500ms, because there is another 200ms empty filler after ITI)
S_ITI = 700; // The time that "+1!" or "0!" stays on the screen
FtoS = 400; // The time from F to S transition
trial_ITI = 800; // Once done with a trial, wait trial_ITI to present next F (i.e. start the next trial)
max_RT = 4000; // Max amount of time for pressing a key
stim_display_fmri = 2000; // The time that the stimulus stays on the screen for fMRI
choice_feedback_fmri = 0; // The time that the choice feedback stays on the screen for fMRI

wrongkey_message_duration = 1000; // The time that wrongkey message stays on the screen
timeout_message_duration = 1000; // The time that timeout message stays on the screen

break_time = 20000; // Max break time between blocks
filler_time = 3000; // The filler time before the start of a new block

timeparams = {
	F_ITI: F_ITI,
	S_ITI: S_ITI,
	FtoS: FtoS,
	trial_ITI: trial_ITI,
	max_RT: max_RT,
	wrongkey_message_duration: wrongkey_message_duration,
	timeout_message_duration: timeout_message_duration,
	break_time: break_time,
	filler_time: filler_time
};

