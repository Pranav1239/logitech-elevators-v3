<?php
/* Receives the website enquiry popup and contact form, emails them to sales. */
const TO   = 'sales@logitechelevators.com';
const FROM = 'info@logitechelevators.com';

$ajax = isset($_SERVER['HTTP_X_REQUESTED_WITH']) && $_SERVER['HTTP_X_REQUESTED_WITH'] === 'fetch';

function finish($ok, $code, $message) {
    global $ajax;
    if ($ajax) {
        http_response_code($code);
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode(['ok' => $ok, 'message' => $message]);
    } elseif ($ok) {
        header('Location: /thank-you', true, 303);
    } else {
        http_response_code($code);
        header('Content-Type: text/html; charset=utf-8');
        echo '<!DOCTYPE html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>Enquiry not sent</title><p>'
            . htmlspecialchars($message, ENT_QUOTES, 'UTF-8') . '</p><p><a href="/contact">Back to the contact form</a></p></html>';
    }
    exit;
}

// Single-line value: control characters removed, so nothing can inject mail headers.
function field($name, $max) {
    $v = isset($_POST[$name]) && is_string($_POST[$name]) ? $_POST[$name] : '';
    $v = trim((string) preg_replace('/[\x00-\x1F\x7F]+/', ' ', $v));
    return function_exists('mb_substr') ? mb_substr($v, 0, $max, 'UTF-8') : substr($v, 0, $max);
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    header('Allow: POST');
    finish(false, 405, 'Please use the enquiry form.');
}
// Hidden field that people never see; bots fill it in.
if (field('website', 100) !== '') {
    finish(true, 200, 'Thank you.');
}

$name    = field('name', 100);
$phone   = field('phone', 20);
$email   = field('email', 100);
$message = isset($_POST['message']) && is_string($_POST['message']) ? trim(substr($_POST['message'], 0, 8000)) : '';
$types   = [
    'Survey'       => 'Free Site Survey',
    'Installation' => 'New Elevator Installation',
    'AMC'          => 'Maintenance & AMC',
    'Modernization'=> 'Elevator Modernization',
    'Emergency'    => '24/7 Breakdown / Support',
];
$key  = field('subject', 30);
$type = isset($types[$key]) ? $types[$key] : 'General enquiry';

$digits = strlen(preg_replace('/\D/', '', $phone));
if ($name === '' || $digits < 7 || $digits > 15) {
    finish(false, 422, 'Please enter your name and a valid phone number.');
}
if ($email !== '' && !filter_var($email, FILTER_VALIDATE_EMAIL)) {
    finish(false, 422, 'Please enter a valid email address.');
}

// At most 5 enquiries per visitor per 10 minutes.
$ip   = isset($_SERVER['REMOTE_ADDR']) ? $_SERVER['REMOTE_ADDR'] : '';
$file = sys_get_temp_dir() . '/le_enquiry_' . md5($ip);
$now  = time();
$hits = array_filter(explode(',', (string) @file_get_contents($file)), function ($t) use ($now) {
    return (int) $t > $now - 600;
});
if (count($hits) >= 5) {
    finish(false, 429, 'Too many requests. Please call us on +91 91481 55617.');
}
$hits[] = $now;
@file_put_contents($file, implode(',', $hits), LOCK_EX);

$body = "New enquiry from the website\n\n"
    . "Name: $name\nPhone: $phone\nEmail: " . ($email !== '' ? $email : '-') . "\nRequirement: $type\n\n"
    . "Message:\n" . ($message !== '' ? $message : '-') . "\n";
$headers = ['From: Logitech Elevators Website <' . FROM . '>', 'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8', 'Content-Transfer-Encoding: 8bit'];
if ($email !== '') {
    $headers[] = 'Reply-To: ' . $email;
}
$subject = '=?UTF-8?B?' . base64_encode("Website enquiry: $type - $name") . '?=';

if (!@mail(TO, $subject, $body, implode("\r\n", $headers), '-f' . FROM)) {
    finish(false, 500, 'We could not send your enquiry. Please call us on +91 91481 55617.');
}
finish(true, 200, 'Thank you. Our team will contact you shortly.');
