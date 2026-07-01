/* These functions will call the PHP files used for saving and uploading your data.
You will only have to change the three string variables outside the functions. */

// URL of where the PHP files are located -- replace with whatever website/directory you end up using
 const save_url = "https://experiments-ccn.berkeley.edu/thal_proj_exp/save_data.php";
 const upload_url = "https://experiments-ccn.berkeley.edu/thal_proj_exp/uploader.php";
 const mail_url = "https://experiments-ccn.berkeley.edu/thal_proj_exp/data/mailer.php";
// name of folder where data will be saved
const data_dir = "data";

// save data as csv
const save_data_csv = function(file_name,toSave) {
    jQuery.ajax({
        type: 'post',
        cache: false,
        url: save_url,
        data: {
            data_dir: data_dir,
            file_name: file_name + '.csv',
            exp_data: toSave.csv()
        }
    });
}

// mail data as csv
const mail_data_csv = function(file_name) {
  jQuery.ajax({
        type: 'post',
        cache: false,
        url: mail_url,
        data: {
            file_name: file_name + '.csv',
        }
    });
}

// upload data as json
const upload_data_csv = function(file_name) {
  jQuery.ajax({
    type: 'post',
    cache: false,
    url: upload_url,
    data: {
      data_dir: data_dir,
      file_name: file_name + '.csv',
    }
  });
}

// save data as json
const save_data_json = function(file_name,toSave) {
  // console.log(file_name);
  // console.log(toSave);
    jQuery.ajax({
        type: 'post',
        cache: false,
        url: save_url,
        data: {
            data_dir: data_dir,
            file_name: file_name + '.json',
            exp_data: toSave.json()
        }
    });
}

const save_data_json_local = function(file_name,to_save) {
  // Convert filtered data to JSON string
  var data = to_save.json();

  // Create a Blob from the JSON data
  var blob = new Blob([data], {type: 'application/json'});

  // Generate a URL for the Blob
  var url = URL.createObjectURL(blob);

  // Create a download link
  var a = document.createElement('a');
  a.href = url;
  a.download = file_name;  // Specify the file name here

  // Append the link to the document and trigger the download
  document.body.appendChild(a);
  a.click();

  // Clean up by removing the link and revoking the Blob URL
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// mail data as json
const mail_data_json = function(file_name) {
  jQuery.ajax({
        type: 'post',
        cache: false,
        url: mail_url,
        data: {
            file_name: file_name + '.json',
        }
    });
}

// upload data as json
const upload_data_json = function(file_name) {
  jQuery.ajax({
    type: 'post',
    cache: false,
    url: upload_url,
    data: {
      data_dir: data_dir,
      file_name: file_name + '.json',
    }
  });
}
