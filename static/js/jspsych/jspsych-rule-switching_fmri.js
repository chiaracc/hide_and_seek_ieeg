
jsPsych.plugins['rule-switching_fmri'] = (function() {

  /*
  DOCUMENTATION

  rule-switching displays one iteration of the rule-switching experiment

  In one iteration, participants see a stimulus, finds a dimension to attend to, and chooses the stimulus of that dimension. 

  rule-switching requires the following variables:
  stimulus: the actual stimulus presented on the screen
  correct_dim: the correct dimension to attend to
  key_answer: the correct key to press
  possible_choices: array of possible choices
  correct_text: the feedback message when the choice is correct
  incorrect_text: the feedback message when the choice is incorrect
  timeout_message: the feedback message when the choice is not fast enough
  wrongkey_message: the feedback message when the choice is not inside choices
  trial_duration: the max amount of time for making a choice
  feedback_duration: how long the feedback message is shown


  rule-switching was created by jl3676@berkeley.edu, based on code
  from Jimmy Xia's categorize-OT code and Josh de Leuw's awesome jsPsych library.
  */

  var correct_audio = new Audio('static/audio/corrSound.wav');
  var incorrect_audio = new Audio('static/audio/incorSound.wav');

  var rectangles = ['rectangle1', 'rectangle2', 'rectangle3', 'rectangle4'];

  var correct_css = `<style>
                    body {
                        display: flex;
                        justify-content: center;
                        align-items: center;
                        height: 100vh;
                        margin: 0;
                    }

                    .container {
                        display: flex;
                        justify-content: space-between;
                    }

                    .rectangle {
                        width: 280px;
                        height: 500px;
                        border: 3px solid black;
                        display: flex;
                        flex-direction: column;
                        justify-content: center;
                        align-items: center;
                        margin: 0 -1.5px;
                    }

                    .bee {
                        max-width: 40%;
                        max-height: 40%;
                    }
                </style>`;

  var plugin = {};

  jsPsych.pluginAPI.registerPreload('categorize-image', 'stimulus', 'image');

  plugin.info = {
    name: 'categorize-image',
    description: '',
    parameters: {
      stimulus: {
        type: jsPsych.plugins.parameterType.HTML_STRING,
        pretty_name: 'stimulus',
        default: undefined,
        description: 'The image content to be displayed.'
      },
      cue: {
        type: jsPsych.plugins.parameterType.INT,
        pretty_name: 'Cue index',
        default: undefined,
        description: 'The index of the cue presented.'
      },
      trial_seq_type: {
        type: jsPsych.plugins.parameterType.INT,
        pretty_name: 'Trial type',
        default: undefined,
        description: 'The type of the trial.'
      },
      stim_seq: { 
        type: jsPsych.plugins.parameterType.LIST,
        pretty_name: 'stimuli sequence',
        default: undefined,
        description: 'The order of colors to be displayed.'
      },
      action_seq: {
        type: jsPsych.plugins.parameterType.LIST,
        pretty_name: 'action sequence',
        default: undefined,
        description: 'The order of actions that match the colors.'
      },
      pumpkin_counts: {
        type: jsPsych.plugins.parameterType.LIST,
        pretty_name: 'pumpkin counts',
        default: undefined,
        description: 'Mapping from action index to pumpkin count.'
      },
      correct_dim: {
        type: jsPsych.plugins.parameterType.INT,
        pretty_name: 'Correct dimension',
        default: undefined,
        description: 'The index of the correct dimension to attend to.'
      },
      correct_loc: {
        type: jsPsych.plugins.parameterType.INT,
        pretty_name: 'Correct location',
        default: undefined,
        description: 'The index of the correct location to attend to in the hierarchical version of the task.'
      },
      ITI: {
        type: jsPsych.plugins.parameterType.INT,
        pretty_name: 'Inter-trial interval',
        default: undefined,
        description: 'The ITI before this trial.'
        // Log the current trial's details to the console for debugging

      },
      key_answer: {
        type: jsPsych.plugins.parameterType.KEYCODE,
        pretty_name: 'Key answer',
        default: undefined,
        description: 'The key to indicate the correct response.'
      },
      choices: {
        type: jsPsych.plugins.parameterType.KEYCODE,
        pretty_name: 'Choices',
        default: jsPsych.ALL_KEYS,
        array: true,
        description: 'The keys the subject is allowed to press to respond to the stimulus.'
      },
      text_answer: {
        type: jsPsych.plugins.parameterType.STRING,
        pretty_name: 'Text answer',
        default: null,
        description: 'Label that is associated with the correct answer.'
      },
      correct_text: {
        type: jsPsych.plugins.parameterType.STRING,
        pretty_name: 'Correct text',
        default: "<p class='feedback'>Correct</p>",
        description: 'String to show when correct answer is given.'
      },
      incorrect_text: {
        type: jsPsych.plugins.parameterType.STRING,
        pretty_name: 'Incorrect text',
        default: "<p class='feedback'>Incorrect</p>",
        description: 'String to show when incorrect answer is given.'
      },
      correct_image: {
        type: jsPsych.plugins.parameterType.STRING,
        pretty_name: 'Correct image',
        default: "<p class='feedback'>Correct</p>",
        description: 'Image to show when correct answer is given.'
      },
      incorrect_image: {
        type: jsPsych.plugins.parameterType.STRING,
        pretty_name: 'Incorrect image',
        default: "<p class='feedback'>Incorrect</p>",
        description: 'Image to show when incorrect answer is given.'
      },
      prompt: {
        type: jsPsych.plugins.parameterType.STRING,
        pretty_name: 'Prompt',
        default: null,
        description: 'Any content here will be displayed below the stimulus.'
      },
      show_stim_with_feedback: {
        type: jsPsych.plugins.parameterType.BOOL,
        default: true,
        no_function: false,
        description: ''
      },
      show_feedback_on_timeout: {
        type: jsPsych.plugins.parameterType.BOOL,
        pretty_name: 'Show feedback on timeout',
        default: false,
        description: 'If true, stimulus will be shown during feedback. If false, only the text feedback will be displayed during feedback.'
      },
      timeout_message: {
        type: jsPsych.plugins.parameterType.STRING,
        pretty_name: 'Timeout message',
        default: "<p>Please respond faster.</p>",
        description: 'The message displayed on a timeout non-response.'
      },
      stimulus_duration: {
        type: jsPsych.plugins.parameterType.INT,
        pretty_name: 'Stimulus duration',
        default: null,
        description: 'How long to hide stimulus.'
      },
      trial_duration: {
        type: jsPsych.plugins.parameterType.INT,
        pretty_name: 'Trial duration',
        default: null,
        description: 'How long to show trial'
      },
      feedback_duration: {
        type: jsPsych.plugins.parameterType.INT,
        pretty_name: 'Feedback duration',
        default: 2000,
        description: 'How long to show feedback.'
      }
    }
  }

  plugin.trial = function(display_element, trial) {

    display_element.innerHTML = trial.stimulus;

    // if prompt is set, show prompt
    if (trial.prompt !== null) {
      display_element.innerHTML += trial.prompt;
    }

    var trial_data = {};

    // create response function
    var after_response = function(info) {

      try {
        for (let i = 0; i < 4; i++) {
          if (jsPsych.pluginAPI.convertKeyCharacterToKeyCode(trial.possible_choices[trial.pumpkin_counts[i]-1]) === info.key) {
            document.getElementById(rectangles[i]).style.backgroundColor = "#F3F3F3";
          }
        }
      } catch (e) {}

      jsPsych.pluginAPI.setTimeout(function() {
        console.log('timeout ends')
        // kill any remaining setTimeout handlers
        jsPsych.pluginAPI.clearAllTimeouts();

        // clear keyboard listener
        jsPsych.pluginAPI.cancelAllKeyboardResponses();

        var correct = false;
        if (trial.key_answer == info.key) {
          correct = true;
        }


        var reward = (Math.random() < reward_prob) * correct; 

        var trial_FS = 1;
        if (trial.audio == 1) { // If audio = 1, that means the sound is up, which means it is the second stage.
          trial_FS = 2;
        }


        
        display_element.innerHTML = '';

        var timeout = info.rt == null;
        doFeedback(reward, timeout, info);
        feedback_timestamp =  Date.now()
        console.log('feedback presented at: ', feedback_timestamp)
        
        // save data
        trial_data = {
          "episode": trial.episode,
          'feedback_timestamp': feedback_timestamp,
          "correct_dim": trial.correct_dim,
          "run": trial.run,
          "trial": trial.trial,
          "trial_seq_type": trial.trial_seq_type,
          "stim_seq": trial.stim_seq,
          "action_seq": trial.action_seq,
          "pumpkin_counts": trial.pumpkin_counts,
          "trial_start": trial.trial_start,
          "trial_end": trial.trial_end,
          "key_answer": trial.key_answer,
          "key_press": info.key,
          "rt": info.rt,
          // "ITI": trial.ITI,
          "correct": correct,
          "reward": reward,
          "ITI": iti_start_time
        };        
      }, Math.max(trial.stimulus_duration-info.rt, choice_feedback_fmri));

    }

      jsPsych.pluginAPI.getKeyboardResponse({
        callback_function: after_response,
        valid_responses: trial.choices,
        rt_method: 'performance',
        persist: false,
        allow_held_key: false
      });
    // }

    if (trial.trial_duration !== null) {
      jsPsych.pluginAPI.setTimeout(function() {
        after_response({
          key: null,
          rt: null
        });
      }, trial.trial_duration);
    }

    function doFeedback(correct, timeout, info) {
      var feedback_duration = trial.feedback_duration;

      if (timeout && !trial.show_feedback_on_timeout) {
        display_element.innerHTML += trial.timeout_message;
        feedback_duration = trial.timeout_message_duration;
      } else {
        // show image during feedback if flag is set
        if (trial.show_stim_with_feedback) {
          display_element.innerHTML = '<img id="jspsych-rule-switching-stimulus" class="jspsych-rule-switching-stimulus" style="position:absolute; top:5%" src="'+trial.stimulus+'"></img>';
        }

        // Jimmy's code:
        if (!trial.possible_choices.includes(String.fromCharCode(info.key).toLowerCase())) {
          display_element.innerHTML += trial.wrongkey_message;
          feedback_duration = trial.wrongkey_message_duration;
        }

        // substitute answer in feedback string.
        if (correct) {
          display_element.innerHTML = trial.correct_text;
          // display_element.innerHTML = "<p class='feedback'>Correct</p>";
          if (trial.audio == 1) {
            correct_audio.play();
          }
        } else {
          if (!trial.possible_choices.includes(String.fromCharCode(info.key).toLowerCase())) {
            display_element.innerHTML = trial.wrongkey_message;
            feedback_duration = trial.wrongkey_message_duration;
          } else {
            function generateIncorrectTextHTML(trial, info) {
              var html = correct_css;
              html += '<div class="container">';
              for (let i = 0; i < 4; i++) {
                if (jsPsych.pluginAPI.convertKeyCharacterToKeyCode(trial.possible_choices[trial.pumpkin_counts[i]-1]) === info.key) {
                  html += '<div class="rectangle"><img src="static/img/no_bee.svg" class="bee"></div>';
                } else {
                  html += '<div class="rectangle"></div>';
                }
              }
              html += '</div>';
              return html;
            }
            display_element.innerHTML = generateIncorrectTextHTML(trial, info);
            // display_element.innerHTML = "<p class='feedback'>Wrong</p>";
            if (trial.audio == 1) {
              incorrect_audio.play();
            }
          }
        }
      }

      // console.log(feedback_duration);
      jsPsych.pluginAPI.setTimeout(function () {
        endTrial();
      }, feedback_duration);
    }

    function endTrial() {
      display_element.innerHTML = '';
      jsPsych.finishTrial(trial_data);
    }

  };

  return plugin;
})();
