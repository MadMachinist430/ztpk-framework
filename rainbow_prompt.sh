#!/bin/bash

# Define rainbow colors
RED='\033[0;31m'
YELLOW='\033[1;33m'
GREEN='\033[0;32m'
CYAN='\033[0;36m'
BLUE='\033[0;34m'
MAGENTA='\033[0;35m'
RESET='\033[0m'

# Function to color input text character by character
colorize_input() {
    local input="$1"
    local colors=("$RED" "$YELLOW" "$GREEN" "$CYAN" "$BLUE" "$MAGENTA")
    local colored=""
    local i=0
    for ((j=0; j<${#input}; j++)); do
        char="${input:$j:1}"
        color="${colors[$((i % ${#colors[@]}))]}"
        colored+="$color$char$RESET"
        ((i++))
    done
    echo -n "$colored"
}

# Set up a custom prompt that colors your input
PS1="\[$RED\]start typing\[$RESET\] > "

# Read input and colorize it
while true; do
    read -e -p "$(colorize_input '> ')" input
    echo "You typed: $(colorize_input "$input")"
    # Execute the input as a command (optional, remove if not needed)
    eval "$input"
done

