// random int generator
const getRandomInt = function(min, max) {
	min = Math.ceil(min);
  	max = Math.floor(max);
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

// random int generator
const getTwoRandomInts = function (min, max) {
  min = Math.ceil(min);
  max = Math.floor(max);
  int1 = Math.floor(Math.random() * (max - min + 1)) + min;
  int2 = int1;
  while (int2 == int1) {
    int2 = Math.floor(Math.random() * (max - min + 1)) + min;
  }
  return [int1, int2];
}

function mean(numbers) {
  var total = 0, i;
  for (i = 0; i < numbers.length; i += 1) {
      total += numbers[i];
  }
  return total / numbers.length;
}


function shuffle(array) {
  var currentIndex = array.length, temporaryValue, randomIndex;

  // While there remain elements to shuffle...
  while (0 !== currentIndex) {

    // Pick a remaining element...
    randomIndex = Math.floor(Math.random() * currentIndex);
    currentIndex -= 1;

    // And swap it with the current element.
    temporaryValue = array[currentIndex];
    array[currentIndex] = array[randomIndex];
    array[randomIndex] = temporaryValue;
  }

  return array;
};

function set_contingency(episodes) {
  var cues_permuted = shuffle([0,1,2,3]);
  var dims_permuted = shuffle([0,1,2]); // shuffle(face, house ,tool)
  var dimension_pairing = [[0, 1], // frequent
                           [1, 2], // frequent
                           [2, 0], // rare
                           [1, 0], // rare
                           [2, 1], // rare
                           [0, 2]] // rare

  var correct_dims = [];
  for (const eps of episodes) {
    switch (eps) {
      case 1:
        correct_dims.push([dims_permuted[dimension_pairing[0][0]], dims_permuted[dimension_pairing[0][1]]]);
        break;
      case 2:
        correct_dims.push([dims_permuted[dimension_pairing[1][0]], dims_permuted[dimension_pairing[1][1]]]);
        break;
      case 3:
        correct_dims.push([dims_permuted[dimension_pairing[2][0]], dims_permuted[dimension_pairing[2][1]]]);
        break;
      case 4:
        correct_dims.push([dims_permuted[dimension_pairing[3][0]], dims_permuted[dimension_pairing[3][1]]]);
        break;
      case 5:
        correct_dims.push([dims_permuted[dimension_pairing[4][0]], dims_permuted[dimension_pairing[4][1]]]);
        break;
      case 6:
        correct_dims.push([dims_permuted[dimension_pairing[5][0]], dims_permuted[dimension_pairing[5][1]]]);
    }
  }

  var transition = {cues_permuted: cues_permuted, 
                    correct_dims: correct_dims};

  return transition;
};

function yolk_assignment(break_episode_number_1, break_episode_number_2, episodes) {
  var freq_to_yolk = [];
  var rare_to_yolk = [];
  for (i=6; i<episodes.length; i++) {
    if (i > 5 && episodes[i] < 3 && i != break_episode_number_1 && i != break_episode_number_2) {
      freq_to_yolk.push(i);
    }
    else if (i > 5 && episodes[i] >= 3) {
      rare_to_yolk.push(i);
    }
  }
  freq_to_yolk = shuffle(freq_to_yolk);
  freq_to_yolk = freq_to_yolk.slice(0, rare_to_yolk.length);
  return [freq_to_yolk, rare_to_yolk];
}


function consecutive(vec) {
  var change_index = [];
  var chunk_length  = [];
  var l = vec.length;

  // First find the positions where the stim sequence change from 1 to 2, or 2 to 1
  for (var i = 1; i < l; i++) {
    if (vec[i] != vec[i-1]) {
      change_index.push(i);
    }
  }
  // Add in the starting and ending position
  change_index.unshift(0);
  change_index.push(l);

  l_index = change_index.length;
  // Use the positions to calculate the length of 1's and 2's.
  for (var j = 1; j < l_index; j++) {
    chunk_length.push(change_index[j] - change_index[j-1]);
  }
  //return chunk_length;
  return Math.max(...chunk_length);
};


function check_seq(vec, cues_permuted, last_episode) {
  var max_consective = consecutive(vec);
  var l = vec.length;
  var one_two = 0;
  var same = 0;
  var temp = JSON.parse(JSON.stringify(vec));
  if (last_episode) {
    cues_permuted = [cues_permuted[3], cues_permuted[1], cues_permuted[2], cues_permuted[0]];
  }
  for (var i = 0; i < l; i++) {
    if (temp[i] == cues_permuted[1]) {
      temp[i] = cues_permuted[0];
    }
    else if (temp[i] == cues_permuted[3]) {
      temp[i] = cues_permuted[2];
    }
  }
  var max_consecutive_cluster = consecutive(temp);

  for (var i = 1; i < l; i++) {
    if (vec[i] == vec[i-1]) {
      same = same + 1;
    } else {
      one_two = one_two + 1;
    }
  }

  var same_transition = 0;

  if (Math.abs(one_two-same*3) <= 2) {
    same_transition = 1;
  }

  if (max_consecutive_cluster < 5 && max_consective < 3 && same_transition == 1) {
    return 1;
  } else {
    return 0;
  }
};


function prepare_cue_sequence(num_present_per_cue, cues_permuted, last_episode) {
  var cue_sequence = [];
  var a = [];

  // construct non random sequence of cues (assumes there are 4 cues)
  for (var i = 1; i <= num_present_per_cue; i++) {
   a.push(0);
   a.push(1);
   a.push(2);
   a.push(3);
  }

  // randomlly generate sequences until finding a good one
  while (cue_sequence.length < 1) {
    temp = shuffle(a);
    var y = check_seq(temp, cues_permuted, last_episode); 
    if (y == 1) {
      cue_sequence = temp;
    }
  }

  return cue_sequence;
}
