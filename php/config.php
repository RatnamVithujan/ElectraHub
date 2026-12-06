<?php
// ElectraHub settings - edit these if your XAMPP MySQL is configured differently.
const DB_HOST = 'localhost';
const DB_NAME = 'electrahub';
const DB_USER = 'root';
const DB_PASS = '';          // XAMPP default is an empty password

const RESERVE_DAYS         = 2;                 // how long a reservation is held
const MAX_QTY_PER_ITEM     = 10;                // max units of one product in a reservation
const MAX_ITEMS_PER_RESERVE = 20;               // max different products in one reservation
const MAX_UPLOAD_BYTES     = 2 * 1024 * 1024;   // 2 MB per image
