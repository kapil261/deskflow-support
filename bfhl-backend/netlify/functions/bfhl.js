exports.handler = async (event, context) => {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Content-Type': 'application/json',
  };

  // Preflight
  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers, body: '' };
  }

  // GET /bfhl
  if (event.httpMethod === 'GET') {
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({ operation_code: 1 }),
    };
  }

  // POST /bfhl
  if (event.httpMethod === 'POST') {
    try {
      const body = JSON.parse(event.body || '{}');
      const { data, file_b64 } = body;

      if (!data || !Array.isArray(data)) {
        return {
          statusCode: 400,
          headers,
          body: JSON.stringify({ is_success: false, error: 'data must be an array' }),
        };
      }

      const USER_ID     = 'kapil_goyal_26062003';
      const EMAIL       = 'kapilgoyal230560@acropolis.in';
      const ROLL_NUMBER = '0827CI231057';

      // Split numbers and alphabets
      const numbers   = data.filter(i => !isNaN(i) && String(i).trim() !== '');
      const alphabets = data.filter(i => /^[a-zA-Z]$/.test(i));
      const lowercase = alphabets.filter(i => /^[a-z]$/.test(i));
      const highest_lowercase_alphabet =
        lowercase.length > 0 ? [lowercase.sort().reverse()[0]] : [];

      // Prime check
      function isPrime(n) {
        const num = parseInt(n);
        if (isNaN(num) || num < 2) return false;
        if (num === 2) return true;
        if (num % 2 === 0) return false;
        for (let i = 3; i <= Math.sqrt(num); i += 2)
          if (num % i === 0) return false;
        return true;
      }
      const is_prime_found = numbers.some(isPrime);

      // File info
      function getFileInfo(b64) {
        if (!b64 || b64.trim() === '') return { file_valid: false };
        try {
          const buf = Buffer.from(b64, 'base64');
          if (buf.length === 0) return { file_valid: false };
          const hex = buf.toString('hex', 0, 12).toUpperCase();
          let mime = 'application/octet-stream';
          if (hex.startsWith('89504E47')) mime = 'image/png';
          else if (hex.startsWith('FFD8FF'))  mime = 'image/jpeg';
          else if (hex.startsWith('25504446')) mime = 'application/pdf';
          else if (hex.startsWith('47494638')) mime = 'image/gif';
          return {
            file_valid: true,
            file_mime_type: mime,
            file_size_kb: (buf.length / 1024).toFixed(2),
          };
        } catch {
          return { file_valid: false };
        }
      }

      const fi = getFileInfo(file_b64);

      const resp = {
        is_success: true,
        user_id: USER_ID,
        email: EMAIL,
        roll_number: ROLL_NUMBER,
        numbers,
        alphabets,
        highest_lowercase_alphabet,
        is_prime_found,
        file_valid: fi.file_valid,
      };

      if (fi.file_valid) {
        resp.file_mime_type = fi.file_mime_type;
        resp.file_size_kb   = fi.file_size_kb;
      }

      return { statusCode: 200, headers, body: JSON.stringify(resp) };
    } catch (err) {
      return {
        statusCode: 500,
        headers,
        body: JSON.stringify({ is_success: false, error: 'Server error' }),
      };
    }
  }

  return {
    statusCode: 405,
    headers,
    body: JSON.stringify({ error: 'Method not allowed' }),
  };
};
