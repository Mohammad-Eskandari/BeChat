#!/bin/sh
(
    set -eu

    BECHAT_SYNAPSE_DB_SECRET="$(cat /run/secrets/synapse_db)"
    if [ "${#BECHAT_SYNAPSE_DB_SECRET}" -lt 32 ]; then
        echo 'Generate an independent Synapse database secret of at least 32 characters.' >&2
        exit 1
    fi
    export BECHAT_SYNAPSE_DB_SECRET
    psql -X -v ON_ERROR_STOP=1 --username postgres --dbname postgres <<'SQL'
\getenv synapse_password BECHAT_SYNAPSE_DB_SECRET
CREATE ROLE synapse LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION PASSWORD :'synapse_password';
CREATE DATABASE synapse OWNER synapse TEMPLATE template0 ENCODING 'UTF8' LC_COLLATE 'C' LC_CTYPE 'C';
REVOKE CONNECT ON DATABASE synapse FROM PUBLIC;
SQL
)
