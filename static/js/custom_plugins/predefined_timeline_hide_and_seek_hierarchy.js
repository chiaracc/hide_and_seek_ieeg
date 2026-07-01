/* define practice instruction trial ========================================================================== */

var practice_instruction_1 = {
  type: "html-keyboard-response",
  stimulus: "<font size ='6'><p style = 'line-height: 1.5'>This is a practice round before the actual experiment.</p>" +
            "<p>[Press SPACEBAR to continue]</p></font>",
  choices: ['space'],
  trial_duration: 60000
};

var practice_instruction_2 = {
  type: "html-keyboard-response",
  stimulus: `
    <style>
      .intro {
          text-align: center;
      }
      .bee {
          width: 100px;  /* Set the width of the bee image */
          height: 100px; /* Set the height of the bee image */
          display: block;
          margin: 0 auto;
      }
      .container {
          display: flex;
          justify-content: center;
      }

      .rectangle {
          width: 140px;
          height: 140px;
          display: flex;
          flex-direction: column;
          justify-content: center;
          align-items: center;
          margin: 0 -.5px;
      }

      .rectangle img {
          max-width: 80%;
          max-height: 80%;
          margin-bottom: 10px;
      }
    </style>
    <div class="intro">
        <img src="static/img/bee.svg" class="bee">
        <p style="font-size: 8;" id="text1">
            You are playing hide-and-seek with a bee! <br>
            The bee hides behind one of 6 bigger animals so you can't see it. <br>
            Your goal is to find the animal that the bee is hiding behind.
        </p>
    </div>
    <div class="container">
        <div class="rectangle" id="rectangle1"></div>
        <div class="rectangle" id="rectangle2"></div>
        <div class="rectangle" id="rectangle3"></div>
        <div class="rectangle" id="rectangle4"></div>
        <div class="rectangle" id="rectangle5"></div>
        <div class="rectangle" id="rectangle6"></div>
    </div>
    <div class="intro">
        <p style="font-size: 8;" id="text1">
            [Press SPACEBAR to continue]
        </p>
    </div>`,
  on_load: function () {
    var images = ['static/img/1.svg', 'static/img/2.svg', 'static/img/3.svg', 'static/img/4.svg', 'static/img/5.svg', 'static/img/6.svg'];
    var rectangles = ['rectangle1', 'rectangle2', 'rectangle3', 'rectangle4', 'rectangle5', 'rectangle6'];
    for (var i = 0; i < images.length; i++) {
      var img = document.createElement('img');
      img.src = images[i];
      img.alt = 'Image';
      document.getElementById(rectangles[i]).appendChild(img);
    }
  },
  choices: ['space'],
  trial_duration: 60000
};

var practice_instruction_3 = {
  type: "html-keyboard-response",
  stimulus: `
    <style>
      .intro {
          text-align: center;
      }

      .container {
          display: flex;
          justify-content: center;
      }

      .rectangle {
          position: relative;
          width: 140px;
          height: 250px;
          border: 1px solid black;
          display: flex;
          flex-direction: column;
          justify-content: center;
          align-items: center;
          margin: 0 -.5px;
      }

      .rectangle img {
          max-width: 80%;
          max-height: 40%;
          margin-bottom: 10px;
      }

      .keys {
          display: flex;
          justify-content: center;
          margin-top: 10px; /* Adjust as needed */
      }

      .key {
          width: 140px;
          text-align: center;
          font-size: 24px; /* Adjust as needed */
        font-weight: bold; /* Makes the text bold */
      }

      .pumpkin-container {
          position: absolute;
          bottom: 0px;
          left: 50%;
          transform: translateX(-50%);  /* Center horizontally */
          display: flex;
          justify-content: center;
          align-items: center;
      }

      .pumpkin {
          margin: 0 1px;  /* Space between pumpkins */
          width: 20px;  /* Fixed width */
          height: 20px;  /* Fixed height */
      }
    </style>
    <div class="intro">
        <p style="font-size: 8;" id="text1">
            You will see a row of 4 pumpkin patches, in which the big animals move randomly. <br>
            Your goal is to find the animal that the bee is hiding behind, count the number of pumpkins <br>
            in the patch it is on, and choose the key corresponding to this number. <br>
            To choose the number of pumpkins, press one of the [U, I, O, P] keys on your keyboard, which correspond to [1, 2, 3, 4]. 
        </p>
    </div>
    <div class="container">
        <div class="rectangle" id="rectangle1"></div>
        <div class="rectangle" id="rectangle2"></div>
        <div class="rectangle" id="rectangle3"></div>
        <div class="rectangle" id="rectangle4"></div>
    </div>
    <div class="intro">
        <p style="font-size: 8;" id="text1">
            [Press SPACEBAR to continue]
        </p>
    </div>`,
  on_load: function () {
    var images = ['static/img/1.svg', 'static/img/2.svg', 'static/img/3.svg', 'static/img/4.svg', 'static/img/5.svg', 'static/img/6.svg'];
    var rectangles = ['rectangle1', 'rectangle2', 'rectangle3', 'rectangle4'];
    var action_seq = [0, 0, 1, 2, 2, 3];

    // For demonstration, setting a fixed number of pumpkins for each rectangle
    // You can replace this with your logic to determine the number of pumpkins
    var pumpkin_counts = [3, 1, 2, 4];

    for (var i = 0; i < images.length; i++) {
      var img = document.createElement('img');
      img.src = images[i];
      img.alt = 'Image';
      var rectangleElement = document.getElementById(rectangles[action_seq[i]]);
      rectangleElement.appendChild(img);

      // Add pumpkins to the rectangle
      const numPumpkins = pumpkin_counts[action_seq[i]];

      // Create a pumpkin container div at the bottom of the rectangle
      var pumpkinContainer = document.createElement('div');
      pumpkinContainer.className = 'pumpkin-container';
      rectangleElement.appendChild(pumpkinContainer);

      // Add the pumpkins to the pumpkin container
      for (let i = 0; i < numPumpkins; i++) {
        var pumpkinImg = document.createElement('img');
        pumpkinImg.src = 'static/img/pumpkin.svg';
        pumpkinImg.alt = 'Pumpkin';
        pumpkinImg.className = 'pumpkin';
        pumpkinContainer.appendChild(pumpkinImg);
      }
    }
  },
  choices: ['space'],
  trial_duration: 60000
};

var practice_instruction_4 = {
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

var practice_instruction_5 = {
  type: "html-keyboard-response",
  stimulus: "<font size ='6'><p style = 'line-height: 1.5'>Now, let's practice choosing the correct key. </br> \
  Based on the number of pumpkins where the chicken is, press one of [U, I, O, P], <br> \
  corresponding to [1, 2, 3, 4] pumpkins, using your right index, middle, ring, and little fingers." + "<p>[Press SPACEBAR to continue]</p></font>",
  choices: ['space'],
  trial_duration: 60000
};

var practice_instruction_6 = {
  type: "html-keyboard-response",
  stimulus: "<font size ='6'><p style = 'line-height: 1.5'>Good job! Now, let's practice catching the bee <br>while it is hiding behind the chicken, among other animals. <br>Find the chicken and choose the number of pumpkins in its patch.</p>" +
    "<p>[Press SPACEBAR to continue]</p></font>",
  choices: ['space'],
  trial_duration: 60000
};

var practice_instruction_7 = {
  type: "html-keyboard-response",
  stimulus: "<font size ='6'><p style = 'line-height: 1.5'>To choose the number of pumpkins, press one of the [U, I, O, P] keys on your keyboard, </br> \
  corresponding to [1, 2, 3, 4] pumpkins, using your right index, middle, ring, and little fingers.</p>" +
    "<p>[Press SPACEBAR to continue]</p></font>",
  choices: ['space'],
  trial_duration: 60000
};

var practice_instruction_8 = {
  type: "html-keyboard-response",
  stimulus: "<font size ='6'><p style = 'line-height: 1.5'>Well done! In the real game, you'll need to figure out by yourself <br>which animal the bee is hiding behind. <br>In the next practice trials, try finding that animal.</p>" +
    "<p>[Press SPACEBAR to continue]</p></font>",
  choices: ['space'],
  trial_duration: 60000
};

var practice_instruction_9 = {
  type: "html-keyboard-response",
  stimulus: "<font size ='6'><p style = 'line-height: 1.5'>Don't worry if you are confused in the beginning,<br />" +
    "simply try following different animals, and you will quickly learn how to find the bee!</p>" +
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
  stimulus: "<font size ='6'><p style = 'line-height: 1.5'>From now on, the bee might secretly move behind a different animal from time to time. <br>If you stop finding the bee behind the animal you were following, you will need to <br>figure out which new one the bee has moved behind by trying different animals out.</p>" +
    "<p>[Press SPACEBAR to continue]</p></font>",
  choices: ['space'],
  trial_duration: 60000
};

var experiment_instruction_3 = {
  type: "html-keyboard-response",
  stimulus: "<font size ='6'><p style = 'line-height: 1.5'>Your goal is to do your best to follow the animal that the bee is hiding behind <br>\
  by pressing the key based on the number of pumpkins in its patch." + 
            "<p>[Press SPACEBAR to continue]</p></font>", 
  choices: ['space'],
  trial_duration: 60000
};

var experiment_instruction_4 = {
  type: "html-keyboard-response",
  stimulus: "<font size ='6'><p style = 'line-height: 1.5'>To choose the number of pumpkins, press one of the [U, I, O, P] keys on your keyboard, </br> \
  corresponding to [1, 2, 3, 4] pumpkins, using your right index, middle, ring, and little fingers.</p>" +
    "<p>[Press SPACEBAR to continue]</p></font>",
  choices: ['space'],
  trial_duration: 60000
};

var experiment_instruction_5 = {
  type: "html-keyboard-response",
  stimulus: "<font size ='6'><p style = 'line-height: 1.5'>Don't worry if you are confused in the beginning,<br />" +
    "simply try following different animals, and you will quickly learn how to find the bee!</p>" +
    "<p>[Press SPACEBAR to continue]</p></font>",
  choices: ['space'],
  trial_duration: 60000
};



