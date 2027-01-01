#pragma once

#include "driver/gpio.h"
#include "driver/i2c_master.h"

class Pantalla {
 public:
  esp_err_t iniciar(gpio_num_t sda, gpio_num_t scl);
  esp_err_t mostrar(const char* const (&lineas)[8]) const;

 private:
  i2c_master_dev_handle_t dispositivo_ = nullptr;
};
