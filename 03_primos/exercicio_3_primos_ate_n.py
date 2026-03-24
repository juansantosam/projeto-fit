n = int(input("Digite um numero inteiro N: "))

if n < 2:
    print("Nao existem numeros primos entre 1 e N.")
    print("Numero de divisoes executadas: 0")
else:
    primos = []
    total_divisoes = 0

    for numero in range(2, n + 1):
        eh_primo = True
        divisor = 2

        while divisor * divisor <= numero:
            total_divisoes += 1

            if numero % divisor == 0:
                eh_primo = False
                break

            divisor += 1

        if eh_primo:
            primos.append(numero)

    print(f"Primos entre 1 e {n}: {primos}")
    print(f"Numero de divisoes executadas: {total_divisoes}")
