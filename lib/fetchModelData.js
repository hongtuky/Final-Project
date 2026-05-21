function fetchModel(url) {
  return new Promise(function (resolve, reject) {
    const request = new XMLHttpRequest();
    request.onreadystatechange = function () {
      if (request.readyState !== 4) {
        return;
      }

      if (request.status !== 200) {
        reject({
          status: request.status,
          statusText: request.statusText,
        });
        return;
      }

      resolve({ data: JSON.parse(request.responseText) });
    };

    request.open("GET", url, true);
    request.send();
  });
}

export default fetchModel;
