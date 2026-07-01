// autosave is a promise that saves all data so far via save_fn under file_name,
// and waits wait_time ms to do so before resolving via upload_fn (to upload the file)
const autosave = (wait_time,save_fn,f_name) => new Promise(upload_fn => {
	save_fn(f_name,jsPsych.data.get());
	setTimeout(upload_fn,wait_time);
})

const block_autosave = (save_fn,f_name,block_data) => new Promise(upload_fn => {
	console.log('saving block data and uploading after 3 seconds...')
	save_fn(f_name,block_data);
	setTimeout(upload_fn,3000); // 3s save time should be plenty
})

// return a boolean that is true if participants completed past instructions/
// practice trials. for OT task, this means the 'condition' column in the data
// contains "experiment"
const autosave_cond = () => {
  let temp = jsPsych.data.get().select('condition').values;
  console.log(temp);
  return temp.includes('experiment');
}

const autosave_on_close_v2 = function(file_name) {
  // check how far they got in task
  let did_actual_exp = autosave_cond();
	let partial_file_name = file_name + '_instructions_only'; //
  autosave(3000,save_data_json,partial_file_name) // autosave
    .then(() => upload_data_json(partial_file_name)); // then upload the file
}

//
//
// const autosave_on_close = function(file_name) {
//   // check how far they got in task
// 	let did_actual_exp = autosave_cond();
// 	let partial_file_name = '';
//   if (did_actual_exp) { // check if participant go to actual exp
//     partial_file_name = file_name + '_partial_completion'; // partial completed data file anem
//     $.ajax({url: endURL, type: "GET", success: data => {alert('Sorry to see you go!');}});
//   } else partial_file_name = file_name + '_instructions_only'; //
//   autosave(15000,save_data_json,partial_file_name) // autosave
//     .then(() => upload_data_json(partial_file_name)); // then upload the file
// }
