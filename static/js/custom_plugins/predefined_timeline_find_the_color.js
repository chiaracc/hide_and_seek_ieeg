/* define practice instruction trial ========================================================================== */

var practice_instruction_1 = {
  type: "html-keyboard-response",
  stimulus: "<font size ='6'><p style = 'line-height: 1.5'>This is a practice round before the actual experiment.<br />" + 
            "Make sure you turn on the audio on your computer!</p>" +
            "<p>[Press SPACEBAR to continue]</p></font>",
  choices: ['space'],
  trial_duration: 60000
};

var practice_instruction_2 = {
  type: "html-keyboard-response",
  stimulus: `
            <head>
            <style>
                body, html {
                    height: 100%;
                    margin: 0;
                    display: flex;
                    justify-content: center;
                    align-items: center;
                }

                .square {
                    position: relative;
                    width: 160pt;
                    height: 120pt;
                    display: flex;
                    justify-content: center;
                    align-items: center;
                    background-color: gray;
                }

                .little-square-container {
                    display: flex;
                    justify-content: space-between;
                    width: 127.5px;
                }

                .little-square {
                    width: 30px;
                    height: 30px;
                    background: white;
                    border: 1.5px solid black;
                }

                .little-square:nth-child(4) {
                    background-color: black;
                    color: white;
                }
            </style>
            </head>
            <body>
                <p style="font-size: 6; position: absolute; top: 10%; left: 50%; transform: translateX(-50%);" id="text1">On each trial, you will see a panel with four little squares, one of which is black.<br>The squares map to the [U, I, O, P] keys on your key board.<br>Your goal is to press the key corresponding to the location of the black square.<br><br>Here, your should press "P" because the 4th square is black. </p>
                <div class="square">
                    <div class="little-square-container">
                        <div class="little-square">U</div>
                        <div class="little-square">I</div>
                        <div class="little-square">O</div>
                        <div class="little-square">P</div>
                    </div>
                </div>
                <p style="font-size: 6; position: absolute; bottom: 10%; left: 50%; transform: translateX(-50%);" id="text2">[Press SPACEBAR to continue]</p>
            </body>`,
  choices: ['space'],
  trial_duration: 60000
};

var practice_instruction_3 = {
  type: "html-keyboard-response",
  stimulus: "<font size ='6'><p style = 'line-height: 1.5'>After choosing a key, you will also hear a sound that indicates the outcome: </br> \
  a rising tone (left) if you press the correct key or a falling tone (right) otherwise. </br> \
  Click on the buttons to hear them and adjust your volume accordingly. <br>Make sure to adjust the volume now to avoid doing it during the task." +
    `<table style="margin-left:auto;margin-right:auto;"><tr><td><input type="button" value="Play feedback audio (correct)" onclick="play_corr()" style="background-color: #4CAF50;border: none;color: white;padding: 15px 32px;text-align: center;text-decoration: none;display: inline-block;font-size: 16px;">
    <audio id="audio_corr" src="static/audio/corrSound.wav"></audio></td>
    <td><input type="button" value="Play feedback audio (incorrect)" onclick="play_incorr()" style="background-color: #f44336;border: none;color: white;padding: 15px 32px;text-align: center;text-decoration: none;display: inline-block;font-size: 16px;">
    <audio id="audio_incorr" src="static/audio/incorSound.wav"></audio></td></tr></table>` +
    "<p>[Press SPACEBAR to continue]</p></font>",
  choices: ['space'],
  trial_duration: 60000
};

var practice_instruction_4 = {
  type: "html-keyboard-response",
  stimulus: "<font size ='6'><p style = 'line-height: 1.5'>Now, let's practice choosing the correct key. </br> \
  Press one of [U, I, O, P] using your right index, middle, ring, and little fingers." + "<p>[Press SPACEBAR to continue]</p></font>",
  choices: ['space'],
  trial_duration: 60000
};

var practice_instruction_5 = {
  type: "html-keyboard-response",
  stimulus: `
            <style>
                .square {
                    position: absolute;
                    width: 80pt;
                    height: 60pt;
                    display: flex;
                    justify-content: center;
                    align-items: center;
                }

                .little-square-container {
                    display: flex;
                    justify-content: space-between;
                    width: 62px;
                }

                .little-square {
                    width: 15px;
                    height: 15px;
                    background: white;
                    border: 1px solid black;
                }

                .fixation-horizontal, .fixation-vertical {
                    position: absolute;
                    background-color: black;
                }

                .fixation-horizontal {
                    width: 10px;
                    height: 1px;
                    left: 50%;
                    top: 50%;
                    transform: translate(-50%, -50%);
                }

                .fixation-vertical {
                    width: 1px;
                    height: 10px;
                    left: 50%;
                    top: 50%;
                    transform: translate(-50%, -50%);
                }
            </style>
            <p style="font-size: 6; position: absolute; top: 10%; left: 50%; transform: translateX(-50%);" id="text1">Good job! Now, let's spice the game up a bit.<br>Instead of a single panel, you will see 6 colored panels like this.</p>
            <div id="container"></div>
            <div class="fixation-horizontal"></div>
            <div class="fixation-vertical"></div>
            <p style="font-size: 6; position: absolute; bottom: 10%; left: 50%; transform: translateX(-50%);" id="text2">[Press SPACEBAR to continue]</p>`,
  on_load: function () {
    const container = document.getElementById('container');
    const n = 6;
    const radiusX = 150; // radius of the circle in the X direction, adjust as needed
    const radiusY = 130; // radius of the circle in the Y direction, adjust as needed
    const centerX = window.innerWidth / 2;
    const centerY = window.innerHeight / 2;

    let colors = ['#F986AE', '#86F29E', '#F99E76', '#FFE976', '#BE96D9', '#86AEF9'];

    stim_seq = [0, 1, 2, 3, 4, 5];
    action_seq = [0, 1, 2, 3].concat([0,1]);

    for (let i = 0; i < n; i++) {
      const angle = 2 * Math.PI * i / n;

      const square = document.createElement('div');
      square.className = 'square';
      square.style.backgroundColor = colors[stim_seq[i]];

      const littleSquareContainer = document.createElement('div');
      littleSquareContainer.className = 'little-square-container';

      // Create a 1x4 grid of little squares inside the colored square
      let littleSquares = [];
      for (let j = 0; j < 4; j++) {
        const littleSquare = document.createElement('div');
        littleSquare.className = 'little-square';

        // Create a text node containing the letter
        const textNode = document.createTextNode(action_keys[j].toUpperCase());

        // Style the text node to center it in the little square
        littleSquare.style.display = 'flex';
        littleSquare.style.justifyContent = 'center';
        littleSquare.style.alignItems = 'center';
        littleSquare.style.color = 'black';

        // Add the text node to the little square
        littleSquare.appendChild(textNode);
        littleSquareContainer.appendChild(littleSquare);
        littleSquares.push(littleSquare);
      }

      // Color the corresponding little square
      littleSquares[action_seq[i]].style.backgroundColor = 'black';
      littleSquares[action_seq[i]].style.color = 'white';

      square.appendChild(littleSquareContainer);

      // Append the square to the container before setting its position
      container.appendChild(square);

      // Now that the square is in the DOM, we can set its position
      const x = centerX + radiusX * Math.cos(angle) - square.offsetWidth / 2;
      const y = centerY + radiusY * Math.sin(angle) - square.offsetHeight / 2;

      square.style.left = `${x}px`;
      square.style.top = `${y}px`;
    }
  },
  choices: ['space'],
  trial_duration: 60000
};

var practice_instruction_6 = {
  type: "html-keyboard-response",
  stimulus: `
            <style>
                .square {
                    position: absolute;
                    width: 80pt;
                    height: 60pt;
                    display: flex;
                    justify-content: center;
                    align-items: center;
                }

                .little-square-container {
                    display: flex;
                    justify-content: space-between;
                    width: 62px;
                }

                .little-square {
                    width: 15px;
                    height: 15px;
                    background: white;
                    border: 1px solid black;
                }

                .fixation-horizontal, .fixation-vertical {
                    position: absolute;
                    background-color: black;
                }

                .fixation-horizontal {
                    width: 10px;
                    height: 1px;
                    left: 50%;
                    top: 50%;
                    transform: translate(-50%, -50%);
                }

                .fixation-vertical {
                    width: 1px;
                    height: 10px;
                    left: 50%;
                    top: 50%;
                    transform: translate(-50%, -50%);
                }
            </style>
            <p style="font-size: 6; position: absolute; top: 5%; left: 50%; transform: translateX(-50%);" id="text1">Your goal is to find which panel you should follow and use its content to choose a key. <br>If you follow the correct panel, you will always find the correct key. <br>For example, if you are following the yellow panel (circled in black), <br>you should use the information in it to choose which key to press.<br>In this example, the correct key is "P".</p>
            <div id="container"></div>
            <div class="fixation-horizontal"></div>
            <div class="fixation-vertical"></div>
            <p style="font-size: 6; position: absolute; bottom: 10%; left: 50%; transform: translateX(-50%);" id="text2">[Press SPACEBAR to continue]</p>`,
  on_load: function () {
    const container = document.getElementById('container');
    const n = 6;
    const radiusX = 150; // radius of the circle in the X direction, adjust as needed
    const radiusY = 130; // radius of the circle in the Y direction, adjust as needed
    const centerX = window.innerWidth / 2;
    const centerY = window.innerHeight / 2;

    let colors = ['#F986AE', '#86F29E', '#F99E76', '#FFE976', '#BE96D9', '#86AEF9'];

    stim_seq = [0, 1, 2, 3, 4, 5];
    action_seq = [0, 1, 2, 3].concat([0, 1]);

    for (let i = 0; i < n; i++) {
      const angle = 2 * Math.PI * i / n;

      const square = document.createElement('div');
      square.className = 'square';
      square.style.backgroundColor = colors[stim_seq[i]];
      if (i == 3) {
        square.style.border = "2px solid black";
      }

      const littleSquareContainer = document.createElement('div');
      littleSquareContainer.className = 'little-square-container';

      // Create a 1x4 grid of little squares inside the colored square
      let littleSquares = [];
      for (let j = 0; j < 4; j++) {
        const littleSquare = document.createElement('div');
        littleSquare.className = 'little-square';

        // Create a text node containing the letter
        const textNode = document.createTextNode(action_keys[j].toUpperCase());

        // Style the text node to center it in the little square
        littleSquare.style.display = 'flex';
        littleSquare.style.justifyContent = 'center';
        littleSquare.style.alignItems = 'center';
        littleSquare.style.color = 'black';

        // Add the text node to the little square
        littleSquare.appendChild(textNode);
        littleSquareContainer.appendChild(littleSquare);
        littleSquares.push(littleSquare);
      }

      // Color the corresponding little square
      littleSquares[action_seq[i]].style.backgroundColor = 'black';
      littleSquares[action_seq[i]].style.color = 'white';

      square.appendChild(littleSquareContainer);

      // Append the square to the container before setting its position
      container.appendChild(square);

      // Now that the square is in the DOM, we can set its position
      const x = centerX + radiusX * Math.cos(angle) - square.offsetWidth / 2;
      const y = centerY + radiusY * Math.sin(angle) - square.offsetHeight / 2;

      square.style.left = `${x}px`;
      square.style.top = `${y}px`;
    }
  },
  choices: ['space'],
  trial_duration: 60000
};

var practice_instruction_7 = {
  type: "html-keyboard-response",
  stimulus: "<font size ='6'><p style = 'line-height: 1.5'>Now, let's practice following the yellow panel and choosing a key using its content. <br>To choose a key, press one of the [U, I, O, P] keys on your keyboard </br> \
  using your right index, middle, ring, and little fingers.</p>" +
    "<p>[Press SPACEBAR to continue]</p></font>",
  choices: ['space'],
  trial_duration: 60000
};

var practice_instruction_8 = {
  type: "html-keyboard-response",
  stimulus: "<font size ='6'><p style = 'line-height: 1.5'>Well done! In the real game, you'll need to figure out by yourself which panel you should follow. <br>In the next practice trials, try to figure out which colored panel to follow.</p>" +
    "<p>[Press SPACEBAR to continue]</p></font>",
  choices: ['space'],
  trial_duration: 60000
};

var practice_instruction_9 = {
  type: "html-keyboard-response",
  stimulus: "<font size ='6'><p style = 'line-height: 1.5'>Don't worry if you are confused in the beginning,<br />" +
    "simply try following different panels, and you will quickly learn how to find the correct key!</p>" +
    "<p>[Press SPACEBAR to continue]</p></font>",
  choices: ['space'],
  trial_duration: 60000
};

/* define experiment instruction trial ========================================================================== */

var experiment_instruction_1 = {
  type: "html-keyboard-response",
  stimulus: "<font size ='6'><p style = 'line-height: 1.5'>Let's move on to the actual experiment!</p>" +
            "<p>[Press SPACEBAR to continue]</p></font>",
  choices: ['space'],
  trial_duration: 60000
};

var experiment_instruction_2 = {
  type: "html-keyboard-response",
  stimulus: "<font size ='6'><p style = 'line-height: 1.5'>From now on, the panel you should follow will change unexpectedly from time to time. <br>If the panel you were following stops giving you correct feedback, you will need to <br>figure out which new one to follow by trying different panels out.</p>" +
    "<p>[Press SPACEBAR to continue]</p></font>",
  choices: ['space'],
  trial_duration: 60000
};

var experiment_instruction_3 = {
  type: "html-keyboard-response",
  stimulus: "<font size ='6'><p style = 'line-height: 1.5'>Your goal is to do your best to follow the panel that gives you correct feedback <br>\
  by pressing the key based on the location of the black square in that panel." + 
            "<p>[Press SPACEBAR to continue]</p></font>", 
  choices: ['space'],
  trial_duration: 60000
};

var experiment_instruction_4 = {
  type: "html-keyboard-response",
  stimulus: "<font size ='6'><p style = 'line-height: 1.5'>To choose a key, press one of the [U, I, O, P] keys on your keyboard </br> \
  using your right index, middle, ring, and little fingers. <br>The keys will no longer be labeled with letters.</p>" +
    "<p>[Press SPACEBAR to continue]</p></font>",
  choices: ['space'],
  trial_duration: 60000
};

var experiment_instruction_5 = {
  type: "html-keyboard-response",
  stimulus: "<font size ='6'><p style = 'line-height: 1.5'>Don't worry if you are confused in the beginning,<br />" +
    "simply try following different panels, and you will quickly learn how to find the correct key!</p>" +
    "<p>[Press SPACEBAR to continue]</p></font>",
  choices: ['space'],
  trial_duration: 60000
};



